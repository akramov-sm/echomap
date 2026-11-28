import { z } from "zod";
import { LIMITS, SENTIMENTS, TONES } from "@/lib/types";

const reviewText = z.string().trim().min(1).max(LIMITS.maxReviewLength);

export const analyzeRequest = z.object({
  reviews: z.array(reviewText).min(1).max(LIMITS.maxReviews),
});

export const replyRequest = z.object({
  review: reviewText,
  tone: z.enum(TONES),
  company: z.string().trim().max(80).optional(),
});

export const chatRequest = z.object({
  reviews: z
    .array(
      z.object({
        text: reviewText,
        sentiment: z.enum(SENTIMENTS),
        themes: z.array(z.string().max(100)).max(3),
      }),
    )
    .min(1)
    .max(LIMITS.maxReviews),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(8000),
      }),
    )
    .min(1)
    .max(LIMITS.maxHistory)
    .refine((messages) => {
      const last = messages[messages.length - 1];
      return last.role === "user" && last.content.length <= LIMITS.maxQuestionLength;
    }),
});
