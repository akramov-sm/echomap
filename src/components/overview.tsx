import {
  averageRating,
  countSentiments,
  moodIndex,
  percent,
  themeStats,
  type ReviewFilter,
} from "@/lib/stats";
import { SENTIMENT_LABELS, SENTIMENTS, type Analysis } from "@/lib/types";
import { SentimentBar, SentimentDot } from "./sentiment";

type Props = {
  analysis: Analysis;
  onOpenReviews: (filter: Partial<ReviewFilter>) => void;
};

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );
}

export function Overview({ analysis, onOpenReviews }: Props) {
  const total = analysis.reviews.length;
  const counts = countSentiments(analysis.reviews);
  const mood = moodIndex(analysis.reviews);
  const rating = averageRating(analysis.reviews);
  const themes = themeStats(analysis);
  const maxTheme = themes[0]?.total ?? 1;
  const problem = [...themes].sort((a, b) => b.negative - a.negative)[0];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <section className="card relative overflow-hidden p-6 sm:col-span-2 lg:row-span-2">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 size-64 rounded-full bg-[radial-gradient(circle,#bf5af233,transparent_70%)]"
        />
        <p className="text-sm font-medium text-accent">Главный вывод AI</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          {analysis.headline}
        </h2>
        <p className="mt-3 text-pretty text-muted">{analysis.summary}</p>
      </section>

      <Metric label="Отзывов" value={String(total)} hint={`Тем найдено: ${themes.length}`} />
      <Metric
        label="Индекс настроения"
        value={mood > 0 ? `+${mood}` : String(mood)}
        hint="Позитив минус негатив, от −100 до +100"
      />

      <section className="card p-5 sm:col-span-2">
        <h2 className="text-sm text-muted">Тональность</h2>
        <div className="mt-3">
          <SentimentBar counts={counts} total={total} />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {SENTIMENTS.map((sentiment) => (
            <button
              key={sentiment}
              type="button"
              className="cursor-pointer rounded-xl p-2 text-left hover:bg-soft"
              onClick={() => onOpenReviews({ sentiment })}
            >
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <SentimentDot sentiment={sentiment} />
                {SENTIMENT_LABELS[sentiment]}
              </span>
              <span className="text-xl font-semibold tabular-nums">
                {percent(counts[sentiment], total)}%
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="card p-5 sm:col-span-2 lg:col-span-3 lg:row-span-2">
        <h2 className="font-semibold">Темы</h2>
        {themes.length === 0 ? (
          <p className="mt-3 text-sm text-muted">AI не выделил тем в этих отзывах.</p>
        ) : (
          <ul className="mt-2">
            {themes.map((theme) => (
              <li key={theme.id}>
                <button
                  type="button"
                  className="grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-xl p-2.5 text-left hover:bg-soft md:grid-cols-[minmax(0,15rem)_1fr_2.5rem]"
                  onClick={() => onOpenReviews({ themeId: theme.id })}
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{theme.name}</span>
                    <span className="block truncate text-xs text-muted" title={theme.description}>
                      {theme.description}
                    </span>
                  </span>
                  <span className="order-3 col-span-2 md:order-none md:col-span-1">
                    <SentimentBar counts={theme} total={maxTheme} />
                    <span className="sr-only">
                      Позитив: {theme.positive}, нейтрально: {theme.neutral}, негатив:{" "}
                      {theme.negative}
                    </span>
                  </span>
                  <span className="text-right font-semibold tabular-nums">{theme.total}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {rating === null ? (
        <Metric
          label="Негативных отзывов"
          value={String(counts.negative)}
          hint="Требуют внимания"
        />
      ) : (
        <Metric label="Средняя оценка" value={rating.toFixed(1)} hint="Из 5, по данным CSV" />
      )}
      <div className="card p-5">
        <p className="text-sm text-muted">Главная проблема</p>
        {problem && problem.negative > 0 ? (
          <>
            <p className="mt-1 text-2xl font-semibold tracking-tight break-words">{problem.name}</p>
            <button
              type="button"
              className="chip mt-3"
              onClick={() => onOpenReviews({ themeId: problem.id, sentiment: "negative" })}
            >
              Негатив: {problem.negative}
            </button>
          </>
        ) : (
          <p className="mt-1 text-lg font-medium">Негатива по темам нет</p>
        )}
      </div>

      {analysis.quotes.length > 0 && (
        <section className="sm:col-span-2 lg:col-span-4" aria-label="Яркие цитаты">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {analysis.quotes.map((quote, i) => (
              <figure key={i} className="card flex flex-col justify-between gap-3 p-5">
                <blockquote className="text-sm break-words">«{quote.text}»</blockquote>
                <figcaption className="flex items-center gap-1.5 text-xs text-muted">
                  {analysis.reviews[quote.reviewIndex] && (
                    <SentimentDot sentiment={analysis.reviews[quote.reviewIndex].sentiment} />
                  )}
                  Отзыв №{quote.reviewIndex + 1}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
