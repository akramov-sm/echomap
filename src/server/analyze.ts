import { z } from "zod";
import { SENTIMENTS, type AnalyzeResult, type Theme } from "@/lib/types";
import type { Prompt } from "./gemini";
import { HttpError } from "./http";
import { labelsPrompt, themesPrompt } from "./prompts";

export type GenerateJson = (prompt: Prompt, schema: object) => Promise<unknown>;

const BATCH_SIZE = 60;
const CONCURRENCY = 3;

const themesResponse = z.object({
  headline: z.string().min(1),
  summary: z.string().min(1),
  themes: z.array(z.object({ name: z.string().min(1), description: z.string() })).min(1),
  quotes: z.array(z.object({ n: z.number(), text: z.string() })),
});

const labelsResponse = z.object({
  items: z.array(
    z.object({
      n: z.number(),
      sentiment: z.enum(SENTIMENTS),
      themes: z.array(z.number()),
    }),
  ),
});

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new HttpError(502, "AI вернул неожиданный формат. Попробуйте ещё раз.");
  }
  return result.data;
}

/** Цитата должна быть дословной; иначе берём начало самого отзыва. */
function exactQuote(review: string, quote: string): string {
  const text = quote.trim();
  if (text && review.includes(text)) return text;
  return review.length > 160 ? `${review.slice(0, 159)}…` : review;
}

type Label = AnalyzeResult["labels"][number];

async function labelBatch(
  batch: string[],
  offset: number,
  themes: Theme[],
  generate: GenerateJson,
): Promise<Label[]> {
  const raw = await generate(
    labelsPrompt(batch, themes.map((t) => `${t.name}: ${t.description}`), offset),
    z.toJSONSchema(labelsResponse),
  );
  const byNumber = new Map(parse(labelsResponse, raw).items.map((item) => [item.n, item]));

  const labels = batch.map((_, i) => byNumber.get(offset + i + 1));
  const missing = labels.filter((label) => !label).length;
  if (missing > batch.length * 0.2) {
    throw new HttpError(502, "AI разметил не все отзывы. Попробуйте ещё раз.");
  }

  return labels.map((label) => ({
    sentiment: label?.sentiment ?? "neutral",
    themeIds: [...new Set(label?.themes ?? [])]
      .flatMap((number) => (themes[number - 1] ? [themes[number - 1].id] : []))
      .slice(0, 3),
  }));
}

export async function analyzeReviews(
  reviews: string[],
  generate: GenerateJson,
): Promise<AnalyzeResult> {
  const overview = parse(
    themesResponse,
    await generate(themesPrompt(reviews), z.toJSONSchema(themesResponse)),
  );
  const themes: Theme[] = overview.themes
    .slice(0, 8)
    .map((theme, i) => ({ id: `t${i + 1}`, ...theme }));

  const offsets = Array.from(
    { length: Math.ceil(reviews.length / BATCH_SIZE) },
    (_, i) => i * BATCH_SIZE,
  );
  const labels: Label[] = [];
  for (let i = 0; i < offsets.length; i += CONCURRENCY) {
    const results = await Promise.all(
      offsets
        .slice(i, i + CONCURRENCY)
        .map((offset) =>
          labelBatch(reviews.slice(offset, offset + BATCH_SIZE), offset, themes, generate),
        ),
    );
    labels.push(...results.flat());
  }

  const quotes = overview.quotes
    .flatMap(({ n, text }) => {
      const review = reviews[n - 1];
      return review ? [{ reviewIndex: n - 1, text: exactQuote(review, text) }] : [];
    })
    .slice(0, 4);

  return {
    headline: overview.headline,
    summary: overview.summary,
    themes,
    labels,
    quotes,
  };
}
