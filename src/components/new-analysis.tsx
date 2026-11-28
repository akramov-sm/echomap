"use client";

import { FileUp, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { errorMessage, postJson } from "@/lib/client";
import { DEMO_REVIEWS, DEMO_TITLE } from "@/lib/demo";
import { decodeFile, parseCsv, parseText, type ParseResult } from "@/lib/parse";
import { saveAnalysis } from "@/lib/storage";
import { analyzeResultSchema, LIMITS, type Analysis } from "@/lib/types";
import { EchoRings } from "./echo-rings";

const MAX_FILE_BYTES = 2_000_000;

type Source = ParseResult & { name: string };

export function NewAnalysis() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [source, setSource] = useState<Source | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const parsed = source ?? parseText(text);
  const count = parsed.reviews.length;

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setError(null);
    if (file.size > MAX_FILE_BYTES) {
      setError("Файл больше 2 МБ. Разделите его на части.");
      return;
    }
    const result = parseCsv(decodeFile(await file.arrayBuffer()));
    if (result.reviews.length === 0) {
      setError("В файле не нашлось отзывов.");
      return;
    }
    setSource({ ...result, name: file.name });
  }

  function useDemo() {
    setError(null);
    setSource({ name: "Демо-данные", reviews: DEMO_REVIEWS, dropped: 0, truncated: 0 });
    setTitle((current) => current || DEMO_TITLE);
  }

  function clearSource() {
    setSource(null);
    setTitle((current) => (current === DEMO_TITLE ? "" : current));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (count === 0 || busy) return;
    setBusy(true);
    setError(null);
    controller.current = new AbortController();
    const { signal } = controller.current;

    try {
      const data = await postJson(
        "/api/analyze",
        { reviews: parsed.reviews.map((review) => review.text) },
        signal,
      );
      const result = analyzeResultSchema.safeParse(data);
      if (!result.success || result.data.labels.length !== count) {
        throw new Error("Сервер вернул неожиданный ответ. Повторите анализ.");
      }
      const { labels, ...overview } = result.data;
      const now = new Date();
      const analysis: Analysis = {
        ...overview,
        id: crypto.randomUUID(),
        title: title.trim() || `Анализ от ${now.toLocaleDateString("ru-RU")}`,
        createdAt: now.toISOString(),
        reviews: parsed.reviews.map((review, i) => ({ ...review, ...labels[i] })),
      };
      try {
        saveAnalysis(analysis);
      } catch {
        throw new Error("Браузер не дал сохранить анализ. Удалите старые или освободите место.");
      }
      router.push(`/app/analysis/${analysis.id}`);
    } catch (caught) {
      if (!signal.aborted) setError(errorMessage(caught));
      setBusy(false);
    }
  }

  if (busy) {
    return (
      <section className="card flex min-h-96 flex-col items-center justify-center p-6 text-center">
        <EchoRings className="w-44" />
        <p role="status" className="mt-4 font-medium">
          AI читает отзывы: {count}
        </p>
        <p className="mt-1 text-sm text-muted">Обычно это занимает меньше минуты.</p>
        <button
          type="button"
          className="btn-ghost mt-5"
          onClick={() => {
            controller.current?.abort();
            setBusy(false);
          }}
        >
          Отменить
        </button>
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6">
      <label className="block">
        <span className="text-sm font-medium">Название (необязательно)</span>
        <input
          className="field mt-1.5"
          value={title}
          maxLength={80}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Например, отзывы за ноябрь"
        />
      </label>

      {source ? (
        <div className="rounded-xl border border-line bg-soft p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-sm font-medium">
              {source.name}: отзывов — {count}
            </p>
            <button
              type="button"
              className="btn-ghost size-10 shrink-0 px-0"
              onClick={clearSource}
              aria-label="Убрать загруженные данные"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {source.reviews.slice(0, 3).map((review, i) => (
              <li key={i} className="truncate">
                {review.text}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <label className="block">
          <span className="text-sm font-medium">Отзывы, по одному на строку</span>
          <textarea
            className="field mt-1.5 min-h-56 resize-y"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={"Курьер опоздал на час\nОтличный кофе, закажу ещё"}
          />
        </label>
      )}

      <div className="flex flex-wrap gap-2">
        <label className="btn-ghost focus-within:outline-2 focus-within:outline-accent">
          <FileUp className="size-4" aria-hidden="true" />
          Загрузить CSV
          <input type="file" accept=".csv,.txt,text/csv" className="sr-only" onChange={onFile} />
        </label>
        <button type="button" className="btn-ghost" onClick={useDemo}>
          Демо-данные
        </button>
      </div>

      {(parsed.dropped > 0 || parsed.truncated > 0) && (
        <p className="text-sm text-muted">
          {parsed.dropped > 0 &&
            `Возьмём первые ${LIMITS.maxReviews} отзывов, пропущено: ${parsed.dropped}. `}
          {parsed.truncated > 0 &&
            `Сокращено до ${LIMITS.maxReviewLength} символов: ${parsed.truncated}.`}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-sm text-muted">
          Отзывов: <span className="tabular-nums">{count}</span> из {LIMITS.maxReviews}
        </p>
        <button type="submit" className="btn-primary" disabled={count === 0}>
          <Sparkles className="size-4" aria-hidden="true" />
          Проанализировать
        </button>
      </div>
    </form>
  );
}
