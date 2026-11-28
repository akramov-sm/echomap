import type { z } from "zod";
import { createRateLimiter } from "./rate-limit";

const MAX_BODY_BYTES = 2_000_000;
const limiter = createRateLimiter({ limit: 20, windowMs: 60_000 });

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
    throw new HttpError(413, "Слишком большой запрос.");
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Некорректный JSON.");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new HttpError(400, "Проверьте входные данные.");
  return parsed.data;
}

/** Общая обвязка API: лимит запросов, проверка тела и единый формат ошибок. */
export function apiRoute<T>(
  schema: z.ZodType<T>,
  handler: (body: T, signal: AbortSignal) => Promise<Response>,
) {
  return async (request: Request): Promise<Response> => {
    try {
      const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
      if (!limiter.allow(ip)) {
        throw new HttpError(429, "Слишком много запросов. Подождите минуту.");
      }
      const body = await readBody(request, schema);
      return await handler(body, request.signal);
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json({ error: error.message }, { status: error.status });
      }
      console.error("Unexpected API error:", error);
      return Response.json({ error: "Внутренняя ошибка сервера." }, { status: 500 });
    }
  };
}
