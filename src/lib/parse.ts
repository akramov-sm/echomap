import Papa from "papaparse";
import { LIMITS, type InputReview } from "./types";

export type ParseResult = {
  reviews: InputReview[];
  /** Сколько отзывов отброшено из-за лимита. */
  dropped: number;
  /** Сколько отзывов обрезано по длине. */
  truncated: number;
};

const TEXT_HEADERS = [
  "text",
  "review",
  "comment",
  "feedback",
  "message",
  "отзыв",
  "текст",
  "комментарий",
  "сообщение",
];
const RATING_HEADERS = ["rating", "score", "stars", "оценка", "рейтинг", "звезды", "звёзды"];

function finalize(items: InputReview[]): ParseResult {
  const cleaned = items
    .map((item) => ({ ...item, text: item.text.trim() }))
    .filter((item) => item.text.length > 0);

  let truncated = 0;
  const reviews = cleaned.slice(0, LIMITS.maxReviews).map((item) => {
    if (item.text.length <= LIMITS.maxReviewLength) return item;
    truncated += 1;
    return { ...item, text: item.text.slice(0, LIMITS.maxReviewLength) };
  });

  return { reviews, dropped: cleaned.length - reviews.length, truncated };
}

export function parseText(input: string): ParseResult {
  return finalize(input.split(/\r?\n/).map((text) => ({ text, rating: null })));
}

function parseRating(value: string | undefined): number | null {
  if (!value) return null;
  const rating = Number(value.trim().replace(",", "."));
  return Number.isFinite(rating) && rating >= 1 && rating <= 5 ? rating : null;
}

function findColumn(header: string[], names: string[]): number {
  return header.findIndex((cell) => names.includes(cell.trim().toLowerCase()));
}

/** Колонка с самым длинным средним текстом — вероятнее всего это отзывы. */
function longestColumn(rows: string[][]): number {
  const width = Math.max(...rows.map((row) => row.length));
  const totals = Array.from({ length: width }, (_, column) =>
    rows.reduce((sum, row) => sum + (row[column]?.length ?? 0), 0),
  );
  return totals.indexOf(Math.max(...totals));
}

/** UTF-8, а если файл не в нём — Windows-1251 (так часто сохраняет Excel). */
export function decodeFile(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1251").decode(buffer);
  }
}

export function parseCsv(content: string): ParseResult {
  const { data } = Papa.parse<string[]>(content.replace(/^﻿/, ""), {
    skipEmptyLines: "greedy",
  });
  if (data.length === 0) return finalize([]);

  const [header, ...rest] = data;
  const namedText = findColumn(header, TEXT_HEADERS);
  const ratingColumn = findColumn(header, RATING_HEADERS);
  const hasHeader = namedText !== -1 || ratingColumn !== -1;
  const rows = hasHeader ? rest : data;
  if (rows.length === 0) return finalize([]);

  const textColumn = namedText !== -1 ? namedText : longestColumn(rows);

  return finalize(
    rows.map((row) => ({
      text: row[textColumn] ?? "",
      rating: ratingColumn === -1 ? null : parseRating(row[ratingColumn]),
    })),
  );
}
