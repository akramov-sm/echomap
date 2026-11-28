import type { SentimentCounts } from "@/lib/stats";
import { SENTIMENT_LABELS, SENTIMENTS, type Sentiment } from "@/lib/types";

export const SENTIMENT_BG: Record<Sentiment, string> = {
  positive: "bg-positive",
  neutral: "bg-neutral",
  negative: "bg-negative",
};

export function SentimentDot({ sentiment }: { sentiment: Sentiment }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2 shrink-0 rounded-full ${SENTIMENT_BG[sentiment]}`}
    />
  );
}

/** Полоса с долями тональности. `total` задаёт масштаб относительно соседних полос. */
export function SentimentBar({ counts, total }: { counts: SentimentCounts; total: number }) {
  return (
    <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-soft">
      {SENTIMENTS.filter((sentiment) => counts[sentiment] > 0).map((sentiment) => (
        <div
          key={sentiment}
          className={SENTIMENT_BG[sentiment]}
          style={{ width: `${(counts[sentiment] / total) * 100}%` }}
          title={`${SENTIMENT_LABELS[sentiment]}: ${counts[sentiment]}`}
        />
      ))}
    </div>
  );
}
