import { analyzeReviews } from "@/server/analyze";
import { generateJson } from "@/server/gemini";
import { apiRoute } from "@/server/http";
import { analyzeRequest } from "@/server/schemas";

export const maxDuration = 120;

export const POST = apiRoute(analyzeRequest, async ({ reviews }, signal) => {
  const result = await analyzeReviews(reviews, (prompt, schema) =>
    generateJson(prompt, schema, signal),
  );
  return Response.json(result);
});
