import { streamText } from "@/server/gemini";
import { apiRoute } from "@/server/http";
import { chatPrompt } from "@/server/prompts";
import { chatRequest } from "@/server/schemas";

export const maxDuration = 60;

export const POST = apiRoute(chatRequest, ({ reviews, messages }, signal) =>
  streamText(chatPrompt(reviews, messages), signal),
);
