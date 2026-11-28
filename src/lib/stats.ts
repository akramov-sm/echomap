import { SENTIMENTS, type Analysis, type Review, type Sentiment, type Theme } from "./types";

export type SentimentCounts = Record<Sentiment, number>;
export type ThemeStat = Theme & SentimentCounts & { total: number };

export function countSentiments(reviews: Review[]): SentimentCounts {
  const counts: SentimentCounts = { positive: 0, neutral: 0, negative: 0 };
  for (const review of reviews) counts[review.sentiment] += 1;
  return counts;
}

export function percent(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

/** Доля позитива минус доля негатива: от −100 до 100. */
export function moodIndex(reviews: Review[]): number {
  if (reviews.length === 0) return 0;
  const { positive, negative } = countSentiments(reviews);
  return Math.round(((positive - negative) / reviews.length) * 100);
}

export function averageRating(reviews: Review[]): number | null {
  const ratings = reviews.flatMap((review) => (review.rating === null ? [] : [review.rating]));
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((total, rating) => total + rating, 0);
  return Math.round((sum / ratings.length) * 10) / 10;
}

export function themeStats(analysis: Analysis): ThemeStat[] {
  return analysis.themes
    .map((theme) => {
      const related = analysis.reviews.filter((review) => review.themeIds.includes(theme.id));
      return { ...theme, ...countSentiments(related), total: related.length };
    })
    .filter((theme) => theme.total > 0)
    .sort((a, b) => b.total - a.total || b.negative - a.negative);
}

export type ReviewFilter = {
  themeId: string | null;
  sentiment: Sentiment | null;
  query: string;
};

export function filterReviews(reviews: Review[], filter: ReviewFilter) {
  const query = filter.query.trim().toLowerCase();
  return reviews
    .map((review, index) => ({ review, index }))
    .filter(
      ({ review }) =>
        (!filter.themeId || review.themeIds.includes(filter.themeId)) &&
        (!filter.sentiment || review.sentiment === filter.sentiment) &&
        (!query || review.text.toLowerCase().includes(query)),
    );
}

export function isSentiment(value: string): value is Sentiment {
  return (SENTIMENTS as readonly string[]).includes(value);
}
