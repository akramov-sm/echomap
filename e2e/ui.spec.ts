import {
  createDemoAnalysis,
  expect,
  expectNoHorizontalScroll,
  mockAi,
  test,
} from "./fixtures";

const VIEWPORTS = [
  { name: "mobile", width: 360, height: 740 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];

for (const viewport of VIEWPORTS) {
  for (const scheme of ["light", "dark"] as const) {
    test(`адаптивность: ${viewport.name}, ${scheme}`, async ({ page }, info) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await mockAi(page);

      const shot = async (name: string) => {
        await expectNoHorizontalScroll(page);
        await page.screenshot({
          path: info.outputPath(`${viewport.name}-${scheme}-${name}.png`),
          fullPage: true,
        });
      };

      await page.goto("/");
      await shot("landing");
      await page.goto("/app");
      await shot("workspace");
      await createDemoAnalysis(page);
      await shot("overview");
      await page.getByRole("tab", { name: "Отзывы и ответы" }).click();
      await page.getByRole("button", { name: "Ответить с AI" }).first().click();
      await page.getByRole("button", { name: "Сгенерировать ответ" }).click();
      await expect(page.getByRole("textbox", { name: "Черновик ответа" })).not.toBeEmpty();
      await shot("reviews");
      await page.getByRole("tab", { name: "Чат" }).click();
      await shot("chat");
    });
  }
}

test("переключение темы сохраняется", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "Переключить тему" }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
});

test("вкладки управляются с клавиатуры", async ({ page }) => {
  await mockAi(page);
  await createDemoAnalysis(page);
  await page.getByRole("tab", { name: "Обзор" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Отзывы и ответы" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: "Обзор" })).toHaveAttribute("aria-selected", "true");
});
