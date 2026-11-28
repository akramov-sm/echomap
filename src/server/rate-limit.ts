/** Простой лимит в памяти инстанса: базовая защита от злоупотреблений. */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, number[]>();

  return {
    allow(key: string, now = Date.now()): boolean {
      const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > 1000) {
        for (const [id, times] of hits) {
          if (times.every((time) => now - time >= windowMs)) hits.delete(id);
        }
      }
      return true;
    },
  };
}
