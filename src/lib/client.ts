const NETWORK_ERROR = "Нет связи с сервером. Проверьте интернет и повторите.";

async function post(url: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(NETWORK_ERROR);
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? `Ошибка сервера (${response.status}).`);
  }
  return response;
}

export async function postJson(url: string, body: unknown, signal?: AbortSignal): Promise<unknown> {
  return (await post(url, body, signal)).json();
}

/** Читает потоковый текстовый ответ и сообщает накопленный текст. */
export async function postStream(
  url: string,
  body: unknown,
  onText: (text: string) => void,
  signal: AbortSignal,
): Promise<string> {
  const response = await post(url, body, signal);
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Пустой ответ сервера.");

  const decoder = new TextDecoder();
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
      onText(text);
    }
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error("Ответ оборвался. Попробуйте ещё раз.");
  }
  if (!text.trim()) throw new Error("AI вернул пустой ответ. Попробуйте ещё раз.");
  return text;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Что-то пошло не так.";
}
