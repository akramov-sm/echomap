import { streamText } from "@/server/gemini";
import { apiRoute } from "@/server/http";
import { replyPrompt } from "@/server/prompts";
import { replyRequest } from "@/server/schemas";

export const maxDuration = 60;

export const POST = apiRoute(replyRequest, ({ review, tone, company }, signal) =>
  streamText(replyPrompt(review, tone, company), signal),
);
