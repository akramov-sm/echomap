export type RetryOptions = {
  attempts: number;
  /** Сколько ждать одну попытку, прежде чем отменить её и повторить. */
  timeoutMs: number;
  delayMs: number;
};

const TRANSIENT_STATUSES = [500, 502, 503, 504];

function isTransient(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" && TRANSIENT_STATUSES.includes(status);
}

/**
 * Повторяет запрос при временных сбоях и зависаниях. Сигнал попытки остаётся
 * связан с внешним, поэтому отмена пользователя прерывает и уже начатый поток.
 */
export async function withRetry<T>(
  run: (signal: AbortSignal) => Promise<T>,
  signal: AbortSignal,
  { attempts, timeoutMs, delayMs }: RetryOptions,
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    signal.throwIfAborted();
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), timeoutMs);
    try {
      return await run(AbortSignal.any([signal, timeout.signal]));
    } catch (error) {
      const retryable = !signal.aborted && (timeout.signal.aborted || isTransient(error));
      if (!retryable || attempt >= attempts) throw error;
    } finally {
      clearTimeout(timer);
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
  }
}
