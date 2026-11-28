import { ApiError, GoogleGenAI } from "@google/genai";
import { HttpError } from "./http";

const DEFAULT_MODEL = "gemini-3.1-flash-lite";

export type Prompt = {
  system: string;
  contents: { role: "user" | "model"; parts: { text: string }[] }[];
  temperature?: number;
};

function client(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new HttpError(503, "AI не настроен: на сервере не задан GEMINI_API_KEY.");
  }
  return new GoogleGenAI({ apiKey });
}

function model(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

/** Переводит ошибки SDK в понятные пользователю, не раскрывая деталей. */
export function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  console.error("Gemini request failed:", error instanceof Error ? error.message : error);
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return new HttpError(429, "Превышен лимит Gemini API. Подождите минуту и повторите.");
    }
    if (error.status === 401 || error.status === 403) {
      return new HttpError(503, "Gemini отклонил ключ API. Проверьте GEMINI_API_KEY.");
    }
  }
  return new HttpError(502, "Не удалось получить ответ от AI. Попробуйте ещё раз.");
}

function request(prompt: Prompt, signal: AbortSignal) {
  return {
    model: model(),
    contents: prompt.contents,
    config: {
      systemInstruction: prompt.system,
      temperature: prompt.temperature ?? 0.4,
      abortSignal: signal,
    },
  };
}

export async function generateJson(
  prompt: Prompt,
  schema: object,
  signal: AbortSignal,
): Promise<unknown> {
  const ai = client();
  try {
    const base = request(prompt, signal);
    const response = await ai.models.generateContent({
      ...base,
      config: {
        ...base.config,
        responseMimeType: "application/json",
        responseJsonSchema: schema,
      },
    });
    return JSON.parse(response.text ?? "");
  } catch (error) {
    throw toHttpError(error);
  }
}

/**
 * Возвращает потоковый текстовый ответ. Первый фрагмент читается заранее,
 * чтобы ошибки ключа и лимитов вернулись с корректным HTTP-статусом.
 */
export async function streamText(prompt: Prompt, signal: AbortSignal): Promise<Response> {
  const ai = client();
  let iterator: AsyncIterator<{ text?: string }>;
  let first: IteratorResult<{ text?: string }>;
  try {
    const stream = await ai.models.generateContentStream(request(prompt, signal));
    iterator = stream[Symbol.asyncIterator]();
    first = await iterator.next();
  } catch (error) {
    throw toHttpError(error);
  }

  const encoder = new TextEncoder();
  let pending: IteratorResult<{ text?: string }> | null = first;

  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const next: IteratorResult<{ text?: string }> = pending ?? (await iterator.next());
        pending = null;
        if (next.done) {
          controller.close();
          return;
        }
        controller.enqueue(encoder.encode(next.value.text ?? ""));
      } catch (error) {
        controller.error(toHttpError(error));
      }
    },
    async cancel() {
      await iterator.return?.();
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
