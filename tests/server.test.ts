import { describe, expect, it } from "vitest";
import { z } from "zod";
import { analyzeReviews, type GenerateJson } from "@/server/analyze";
import { apiRoute } from "@/server/http";
import { createRateLimiter } from "@/server/rate-limit";
import { withRetry } from "@/server/retry";
import { chatRequest } from "@/server/schemas";

const overview = {
  headline: "Вывод",
  summary: "Резюме",
  themes: [{ name: "Доставка", description: "Сроки" }],
  quotes: [
    { n: 1, text: "опоздала" },
    { n: 2, text: "выдуманная цитата" },
    { n: 999, text: "нет такого" },
  ],
};

/** Подставной генератор: размечает все номера из запроса. */
function fakeModel(batches: number[]): GenerateJson {
  return async (prompt) => {
    if (prompt.system.includes("headline")) return overview;
    const items = prompt.contents[0].parts[0].text
      .split("\n")
      .map((line) => JSON.parse(line) as { n: number });
    batches.push(items.length);
    return { items: items.map(({ n }) => ({ n, sentiment: "negative", themes: [1, 1, 7] })) };
  };
}

describe("analyzeReviews", () => {
  it("размечает пачками и чистит ответ модели", async () => {
    const reviews = Array.from({ length: 130 }, (_, i) =>
      i === 0 ? "Доставка опоздала" : `Отзыв ${i}`,
    );
    const batches: number[] = [];
    const result = await analyzeReviews(reviews, fakeModel(batches));

    expect(batches).toEqual([60, 60, 10]);
    expect(result.labels).toHaveLength(130);
    expect(result.labels[129]).toEqual({ sentiment: "negative", themeIds: ["t1"] });
    expect(result.quotes).toEqual([
      { reviewIndex: 0, text: "опоздала" },
      { reviewIndex: 1, text: "Отзыв 1" },
    ]);
  });

  it("отклоняет неполную разметку и неверный формат", async () => {
    await expect(
      analyzeReviews(["a", "b"], async (prompt) =>
        prompt.system.includes("headline") ? overview : { items: [] },
      ),
    ).rejects.toMatchObject({ status: 502 });
    await expect(analyzeReviews(["a"], async () => ({}))).rejects.toMatchObject({ status: 502 });
  });
});

describe("rate limiter", () => {
  it("ограничивает и восстанавливается", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect([limiter.allow("a", 0), limiter.allow("a", 1), limiter.allow("a", 2)]).toEqual([
      true,
      true,
      false,
    ]);
    expect(limiter.allow("b", 2)).toBe(true);
    expect(limiter.allow("a", 1500)).toBe(true);
  });
});

describe("apiRoute", () => {
  const route = apiRoute(z.object({ value: z.string() }), async ({ value }) =>
    Response.json({ value }),
  );
  const call = (body: string) =>
    route(new Request("http://localhost/api", { method: "POST", body }));

  it("проверяет тело запроса", async () => {
    expect((await call("{")).status).toBe(400);
    expect((await call("{}")).status).toBe(400);
    expect(await (await call('{"value":"ok"}')).json()).toEqual({ value: "ok" });
  });
});

describe("chatRequest", () => {
  const reviews = [{ text: "ok", sentiment: "positive", themes: [] }];

  it("требует, чтобы последним был вопрос пользователя", () => {
    const ok = { reviews, messages: [{ role: "user", content: "Что?" }] };
    const bad = { reviews, messages: [{ role: "assistant", content: "Ответ" }] };
    expect(chatRequest.safeParse(ok).success).toBe(true);
    expect(chatRequest.safeParse(bad).success).toBe(false);
  });
});

describe("withRetry", () => {
  const options = { attempts: 3, timeoutMs: 20, delayMs: 1 };
  const signal = new AbortController().signal;

  it("повторяет временный сбой и зависший запрос", async () => {
    let calls = 0;
    const result = await withRetry(
      (attempt) => {
        calls += 1;
        if (calls === 1) return Promise.reject(Object.assign(new Error("busy"), { status: 503 }));
        if (calls === 2) {
          return new Promise<string>((_, reject) =>
            attempt.addEventListener("abort", () => reject(new Error("aborted"))),
          );
        }
        return Promise.resolve("ok");
      },
      signal,
      options,
    );
    expect(result).toBe("ok");
    expect(calls).toBe(3);
  });

  it("не повторяет ошибки запроса и сдаётся после лимита", async () => {
    for (const [status, expected] of [
      [400, 1],
      [429, 1],
      [503, 3],
    ]) {
      let calls = 0;
      const failing = () => {
        calls += 1;
        return Promise.reject(Object.assign(new Error("x"), { status }));
      };
      await expect(withRetry(failing, signal, options)).rejects.toThrow("x");
      expect(calls).toBe(expected);
    }
  });
});
