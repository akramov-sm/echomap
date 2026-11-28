import { averageRating, countSentiments, moodIndex, percent, themeStats } from "./stats";
import { SENTIMENT_LABELS, type Analysis } from "./types";

/** Экранирует ячейку CSV и защищает от формул-инъекций в Excel. */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(analysis: Analysis): string {
  const names = new Map(analysis.themes.map((theme) => [theme.id, theme.name]));
  const rows = analysis.reviews.map((review, index) => [
    String(index + 1),
    review.text,
    review.rating === null ? "" : String(review.rating),
    SENTIMENT_LABELS[review.sentiment],
    review.themeIds.map((id) => names.get(id) ?? id).join("; "),
  ]);
  return [["№", "Отзыв", "Оценка", "Тональность", "Темы"], ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
}

export function toMarkdown(analysis: Analysis): string {
  const total = analysis.reviews.length;
  const counts = countSentiments(analysis.reviews);
  const rating = averageRating(analysis.reviews);

  return [
    `# ${analysis.title}`,
    "",
    `**${analysis.headline}**`,
    "",
    analysis.summary,
    "",
    "## Цифры",
    "",
    `- Отзывов: ${total}`,
    `- Позитив: ${percent(counts.positive, total)}%`,
    `- Нейтрально: ${percent(counts.neutral, total)}%`,
    `- Негатив: ${percent(counts.negative, total)}%`,
    `- Индекс настроения: ${moodIndex(analysis.reviews)}`,
    ...(rating === null ? [] : [`- Средняя оценка: ${rating}`]),
    "",
    "## Темы",
    "",
    ...themeStats(analysis).map(
      (theme) =>
        `- **${theme.name}** (${theme.total}, негативных: ${theme.negative}). ${theme.description}`,
    ),
    "",
    "## Цитаты",
    "",
    ...analysis.quotes.map((quote) => `> ${quote.text} (отзыв №${quote.reviewIndex + 1})\n`),
  ].join("\n");
}
