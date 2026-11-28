import { z } from "zod";

export const LIMITS = {
  maxReviews: 300,
  maxReviewLength: 1000,
  maxQuestionLength: 600,
  maxHistory: 12,
  maxStoredAnalyses: 20,
} as const;

export const SENTIMENTS = ["positive", "neutral", "negative"] as const;
export const TONES = ["friendly", "business", "apology"] as const;

export type Sentiment = (typeof SENTIMENTS)[number];
export type Tone = (typeof TONES)[number];

export const SENTIMENT_LABELS: Record<Sentiment, string> = {
  positive: "Позитив",
  neutral: "Нейтрально",
  negative: "Негатив",
};

export const TONE_LABELS: Record<Tone, string> = {
  friendly: "Дружелюбный",
  business: "Деловой",
  apology: "Извиняющийся",
};

export const themeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
});

export const quoteSchema = z.object({
  reviewIndex: z.number().int().nonnegative(),
  text: z.string(),
});

export const analyzeResultSchema = z.object({
  headline: z.string(),
  summary: z.string(),
  themes: z.array(themeSchema),
  labels: z.array(
    z.object({
      sentiment: z.enum(SENTIMENTS),
      themeIds: z.array(z.string()),
    }),
  ),
  quotes: z.array(quoteSchema),
});

export const reviewSchema = z.object({
  text: z.string(),
  rating: z.number().nullable(),
  sentiment: z.enum(SENTIMENTS),
  themeIds: z.array(z.string()),
});

export const analysisSchema = z.object({
  id: z.string(),
  title: z.string(),
  createdAt: z.string(),
  headline: z.string(),
  summary: z.string(),
  themes: z.array(themeSchema),
  quotes: z.array(quoteSchema),
  reviews: z.array(reviewSchema),
});

export type Theme = z.infer<typeof themeSchema>;
export type AnalyzeResult = z.infer<typeof analyzeResultSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type InputReview = { text: string; rating: number | null };
export type ChatMessage = { role: "user" | "assistant"; content: string };
