import { readFile } from "node:fs/promises";
import { createDemoAnalysis, expect, mockAi, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await mockAi(page);
});

test("лендинг ведёт в приложение", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Голос клиента");
  await page.getByRole("link", { name: "Начать анализ" }).click();
  await expect(page.getByRole("heading", { name: "Новый анализ" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Проанализировать" })).toBeDisabled();
});

test("демо-анализ: дашборд, фильтр по теме, ответ и копирование", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await createDemoAnalysis(page);

  await expect(page.getByRole("heading", { name: "Демо: доставка кофе" })).toBeVisible();
  await expect(page.getByText("Кофе любят, но доставка подводит")).toBeVisible();
  await expect(page.getByText("Средняя оценка")).toBeVisible();

  await page.getByRole("button", { name: /^Доставка/ }).click();
  await expect(page.getByRole("tab", { name: "Отзывы и ответы" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByText("Показано: 12 из 24")).toBeVisible();

  await page.getByRole("button", { name: "Ответить с AI" }).first().click();
  await expect(page.getByRole("button", { name: "Извиняющийся" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Деловой" }).click();
  const request = page.waitForRequest("**/api/reply");
  await page.getByRole("button", { name: "Сгенерировать ответ" }).click();
  expect((await request).postDataJSON()).toMatchObject({ tone: "business" });

  const draft = page.getByRole("textbox", { name: "Черновик ответа" });
  await expect(draft).toHaveValue(/Нам очень жаль/);
  await draft.fill("Исправленный ответ");
  await page.getByRole("button", { name: "Копировать" }).click();
  await expect(page.getByRole("button", { name: "Скопировано" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Исправленный ответ");

  // Черновик переживает смену фильтра и вкладки.
  await page.getByRole("searchbox", { name: "Поиск по отзывам" }).fill("такого точно нет");
  await expect(page.getByText("Под эти фильтры ничего не подходит.")).toBeVisible();
  await page.getByRole("button", { name: "Сбросить фильтры" }).click();
  await page.getByRole("tab", { name: "Обзор" }).click();
  await page.getByRole("tab", { name: "Отзывы и ответы" }).click();
  await expect(draft).toHaveValue("Исправленный ответ");
});

test("чат отвечает и сохраняет историю между вкладками", async ({ page }) => {
  await createDemoAnalysis(page);
  await page.getByRole("tab", { name: "Чат" }).click();
  await page.getByRole("button", { name: "Что исправить в первую очередь?" }).click();
  const log = page.getByRole("log");
  await expect(log).toContainText("Чаще всего жалуются на доставку");

  await page.getByRole("textbox", { name: "Ваш вопрос" }).fill("А что хвалят?");
  const request = page.waitForRequest("**/api/chat");
  await page.getByRole("button", { name: "Отправить" }).click();
  expect((await request).postDataJSON().messages).toHaveLength(3);

  await page.getByRole("tab", { name: "Обзор" }).click();
  await page.getByRole("tab", { name: "Чат" }).click();
  await expect(log).toContainText("А что хвалят?");
});

test("история, экспорт и удаление", async ({ page }) => {
  await createDemoAnalysis(page);

  const csvDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV" }).click();
  const csv = await readFile(await (await csvDownload).path(), "utf-8");
  expect(csv).toContain('"Отзыв"');
  expect(csv.split("\r\n")).toHaveLength(25);

  const mdDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Markdown" }).click();
  expect((await mdDownload).suggestedFilename()).toBe("Демо доставка кофе.md");

  await page.reload();
  await expect(page.getByRole("heading", { name: "Демо: доставка кофе" })).toBeVisible();

  await page.getByRole("link", { name: "Все анализы" }).click();
  await page.getByRole("button", { name: "Удалить «Демо: доставка кофе»" }).click();
  await page.getByRole("button", { name: "Удалить", exact: true }).click();
  await expect(page.getByText("Здесь появятся ваши анализы.")).toBeVisible();
});

test("загрузка CSV в кодировке Windows-1251", async ({ page }) => {
  await page.goto("/app");
  // «Отзыв\nОпоздали» в Windows-1251.
  const buffer = Buffer.from([
    0xce, 0xf2, 0xe7, 0xfb, 0xe2, 0x0a, 0xce, 0xef, 0xee, 0xe7, 0xe4, 0xe0, 0xeb, 0xe8,
  ]);
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "reviews.csv", mimeType: "text/csv", buffer });
  await expect(page.getByText("reviews.csv: отзывов — 1")).toBeVisible();
  await expect(page.getByText("Опоздали")).toBeVisible();
  await page.getByRole("button", { name: "Проанализировать" }).click();
  await expect(page).toHaveURL(/\/app\/analysis\//);
});

test("ошибка AI показывается, введённый текст не теряется", async ({ page }) => {
  await page.route("**/api/analyze", (route) =>
    route.fulfill({ status: 429, json: { error: "Превышен лимит Gemini API." } }),
  );
  await page.goto("/app");
  const input = page.getByRole("textbox", { name: "Отзывы, по одному на строку" });
  await input.fill("Первый отзыв\nВторой отзыв");
  await page.getByRole("button", { name: "Проанализировать" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Превышен лимит" })).toBeVisible();
  await expect(input).toHaveValue("Первый отзыв\nВторой отзыв");
});

test("неизвестный отчёт и несуществующая страница", async ({ page }) => {
  await page.goto("/app/analysis/unknown");
  await expect(page.getByRole("heading", { name: "Отчёт не найден" })).toBeVisible();
  const response = await page.goto("/nope");
  expect(response?.status()).toBe(404);
});
