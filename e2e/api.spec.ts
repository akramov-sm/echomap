import { expect, test } from "@playwright/test";

test("API отклоняет неверные запросы", async ({ request }) => {
  for (const url of ["/api/analyze", "/api/reply", "/api/chat"]) {
    const response = await request.post(url, { data: {} });
    expect(response.status(), url).toBe(400);
    expect(await response.json()).toHaveProperty("error");
  }
});

/** Настоящий Gemini. Запуск: E2E_LIVE=1 npm run e2e */
test.describe("живой Gemini API", () => {
  test.skip(!process.env.E2E_LIVE, "нужны E2E_LIVE=1 и GEMINI_API_KEY на сервере");
  test.describe.configure({ mode: "serial" });
  test.setTimeout(240_000);

  test("полный путь: анализ, ответ клиенту и чат", async ({ page }) => {
    await page.goto("/app");
    await page.getByRole("button", { name: "Демо-данные" }).click();
    await page.getByRole("button", { name: "Проанализировать" }).click();
    await expect(page).toHaveURL(/\/app\/analysis\//, { timeout: 120_000 });
    await expect(page.getByText("Главный вывод AI")).toBeVisible();
    await page.screenshot({ path: test.info().outputPath("live-overview.png"), fullPage: true });

    await page.getByRole("tab", { name: "Отзывы и ответы" }).click();
    await page.getByRole("button", { name: "Ответить с AI" }).first().click();
    await page.getByRole("button", { name: "Сгенерировать ответ" }).click();
    await expect(page.getByRole("button", { name: "Копировать" })).toBeVisible({
      timeout: 30_000,
    });
    const reply = await page.getByRole("textbox", { name: "Черновик ответа" }).inputValue();
    expect(reply.length).toBeGreaterThan(20);
    console.log("Ответ клиенту:", reply);

    await page.getByRole("tab", { name: "Чат" }).click();
    await page.getByRole("button", { name: "Что исправить в первую очередь?" }).click();
    const chat = page.getByRole("region", { name: "Чат", exact: true });
    const send = page.getByRole("button", { name: "Отправить" });
    // Пока идёт ответ, вместо «Отправить» показана кнопка остановки.
    await expect(send).toBeVisible({ timeout: 60_000 });

    await page.getByRole("textbox", { name: "Ваш вопрос" }).fill("Есть жалобы на оплату?");
    await send.click();
    await expect(send).toBeVisible({ timeout: 60_000 });
    await expect(chat.getByRole("alert")).toHaveCount(0);
    await expect(chat.getByText("AI:", { exact: true })).toHaveCount(2);
    console.log("Чат:", await page.getByRole("log").innerText());
  });
});
