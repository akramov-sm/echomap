import { describe, expect, it } from "vitest";
import { csvCell, toCsv, toMarkdown } from "@/lib/export";
import { parseCsv, parseText } from "@/lib/parse";
import { averageRating, filterReviews, moodIndex, percent, themeStats } from "@/lib/stats";
import { decodeAnalyses } from "@/lib/storage";
import { LIMITS, type Analysis } from "@/lib/types";

const analysis: Analysis = {
  id: "a1",
  title: "Тест",
  createdAt: "2026-01-01T00:00:00.000Z",
  headline: "Доставка подводит",
  summary: "Резюме",
  themes: [
    { id: "delivery", name: "Доставка", description: "Сроки" },
    { id: "taste", name: "Вкус", description: "Качество" },
    { id: "empty", name: "Пусто", description: "Нет отзывов" },
  ],
  quotes: [{ reviewIndex: 0, text: "Опоздали" }],
  reviews: [
    { text: "Опоздали", rating: 1, sentiment: "negative", themeIds: ["delivery"] },
    { text: "Вкусно", rating: 5, sentiment: "positive", themeIds: ["taste"] },
    { text: "Привезли", rating: null, sentiment: "neutral", themeIds: ["delivery"] },
    { text: "=HYPERLINK(1)", rating: null, sentiment: "positive", themeIds: ["taste"] },
  ],
};

describe("parseText", () => {
  it("делит на строки и убирает пустые", () => {
    expect(parseText(" один \n\n два\r\n").reviews.map((r) => r.text)).toEqual(["один", "два"]);
  });

  it("применяет лимиты", () => {
    const long = "x".repeat(LIMITS.maxReviewLength + 5);
    const result = parseText(Array(LIMITS.maxReviews + 2).fill(long).join("\n"));
    expect(result.reviews).toHaveLength(LIMITS.maxReviews);
    expect(result.dropped).toBe(2);
    expect(result.truncated).toBe(LIMITS.maxReviews);
    expect(result.reviews[0].text).toHaveLength(LIMITS.maxReviewLength);
  });
});

describe("parseCsv", () => {
  it("находит колонки по заголовкам и понимает кавычки", () => {
    const result = parseCsv('﻿Оценка;Отзыв\n5;"Отлично; быстро"\n9;Плохо\n');
    expect(result.reviews).toEqual([
      { text: "Отлично; быстро", rating: 5 },
      { text: "Плохо", rating: null },
    ]);
  });

  it("без заголовков берёт самую длинную колонку", () => {
    const result = parseCsv("1,Очень долгая доставка\n2,Прекрасный вкус кофе");
    expect(result.reviews.map((r) => r.text)).toEqual([
      "Очень долгая доставка",
      "Прекрасный вкус кофе",
    ]);
  });

  it("возвращает пустой список для пустого файла", () => {
    expect(parseCsv("").reviews).toEqual([]);
    expect(parseCsv("text,rating\n").reviews).toEqual([]);
  });
});

describe("stats", () => {
  it("считает метрики", () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(1, 0)).toBe(0);
    expect(moodIndex(analysis.reviews)).toBe(25);
    expect(averageRating(analysis.reviews)).toBe(3);
    expect(averageRating([])).toBeNull();
  });

  it("сортирует темы и скрывает пустые", () => {
    const stats = themeStats(analysis);
    expect(stats.map((t) => t.id)).toEqual(["delivery", "taste"]);
    expect(stats[0]).toMatchObject({ total: 2, negative: 1, neutral: 1 });
  });

  it("фильтрует отзывы и сохраняет исходный номер", () => {
    const found = filterReviews(analysis.reviews, {
      themeId: "delivery",
      sentiment: null,
      query: "ПРИВЕЗ",
    });
    expect(found.map((f) => f.index)).toEqual([2]);
  });
});

describe("export", () => {
  it("защищает CSV от формул и кавычек", () => {
    expect(csvCell("=1+1")).toBe(`"'=1+1"`);
    expect(csvCell('a"b')).toBe('"a""b"');
    expect(toCsv(analysis)).toContain(`"'=HYPERLINK(1)"`);
  });

  it("собирает Markdown", () => {
    const markdown = toMarkdown(analysis);
    expect(markdown).toContain("**Доставка**");
    expect(markdown).toContain("Средняя оценка: 3");
  });
});

describe("storage", () => {
  it("пропускает повреждённые данные", () => {
    expect(decodeAnalyses("не json")).toEqual([]);
    expect(decodeAnalyses("{}")).toEqual([]);
    expect(decodeAnalyses(JSON.stringify([analysis, { id: 1 }]))).toEqual([analysis]);
  });
});
