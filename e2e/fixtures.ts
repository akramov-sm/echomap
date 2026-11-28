import { test as base, expect, type Page } from "@playwright/test";

/** Любая ошибка в консоли или на странице проваливает тест. */
export const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        // Ожидаемые ответы 4xx/5xx браузер сам пишет в консоль — их не считаем.
        if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
          errors.push(message.text());
        }
      });
      await use();
      expect(errors, "ошибки в консоли").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Подменяет AI-ответы, чтобы проверки интерфейса были детерминированными. */
export async function mockAi(page: Page) {
  await page.route("**/api/analyze", async (route) => {
    const { reviews } = route.request().postDataJSON() as { reviews: string[] };
    await route.fulfill({
      json: {
        headline: "Кофе любят, но доставка подводит",
        summary: "Клиенты хвалят вкус и жалуются на опоздания.",
        themes: [
          { id: "t1", name: "Доставка", description: "Сроки и курьеры" },
          { id: "t2", name: "Качество кофе", description: "Вкус и свежесть" },
        ],
        labels: reviews.map((_, i) =>
          i % 2 === 0
            ? { sentiment: "negative", themeIds: ["t1"] }
            : { sentiment: "positive", themeIds: ["t2"] },
        ),
        quotes: [{ reviewIndex: 0, text: reviews[0] }],
      },
    });
  });
  await page.route("**/api/reply", (route) =>
    route.fulfill({
      contentType: "text/plain; charset=utf-8",
      body: "Нам очень жаль, что так вышло. Мы уже разбираемся.",
    }),
  );
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      contentType: "text/plain; charset=utf-8",
      body: "Чаще всего жалуются на доставку (№1).",
    }),
  );
}

export async function createDemoAnalysis(page: Page) {
  await page.goto("/app");
  await page.getByRole("button", { name: "Демо-данные" }).click();
  await page.getByRole("button", { name: "Проанализировать" }).click();
  await expect(page).toHaveURL(/\/app\/analysis\//);
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, "горизонтальная прокрутка").toBeLessThanOrEqual(0);
}
