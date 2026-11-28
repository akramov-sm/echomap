"use client";

import { Search, Sparkles } from "lucide-react";
import { useState } from "react";
import { filterReviews, isSentiment, type ReviewFilter } from "@/lib/stats";
import { SENTIMENT_LABELS, SENTIMENTS, type Analysis } from "@/lib/types";
import { ReplyPanel } from "./reply-panel";
import { SentimentDot } from "./sentiment";

type Props = {
  analysis: Analysis;
  filter: ReviewFilter;
  onFilter: (filter: ReviewFilter) => void;
};

export function ReviewList({ analysis, filter, onFilter }: Props) {
  // Открытые панели не закрываются сами, чтобы не потерять черновики.
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const visible = filterReviews(analysis.reviews, filter);
  const themeNames = new Map(analysis.themes.map((theme) => [theme.id, theme.name]));

  function toggle(index: number) {
    const next = new Set(open);
    if (!next.delete(index)) next.add(index);
    setOpen(next);
  }

  return (
    <div className="space-y-3">
      <div className="card grid gap-2 p-3 md:grid-cols-[1fr_auto_auto]">
        <label className="relative">
          <span className="sr-only">Поиск по отзывам</span>
          <Search className="absolute top-3 left-3 size-4 text-muted" aria-hidden="true" />
          <input
            type="search"
            className="field pl-9"
            placeholder="Поиск по отзывам"
            value={filter.query}
            onChange={(event) => onFilter({ ...filter, query: event.target.value })}
          />
        </label>
        <label>
          <span className="sr-only">Тема</span>
          <select
            className="field"
            value={filter.themeId ?? ""}
            onChange={(event) => onFilter({ ...filter, themeId: event.target.value || null })}
          >
            <option value="">Все темы</option>
            {analysis.themes.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Тональность</span>
          <select
            className="field"
            value={filter.sentiment ?? ""}
            onChange={(event) => {
              const { value } = event.target;
              onFilter({ ...filter, sentiment: isSentiment(value) ? value : null });
            }}
          >
            <option value="">Любая тональность</option>
            {SENTIMENTS.map((sentiment) => (
              <option key={sentiment} value={sentiment}>
                {SENTIMENT_LABELS[sentiment]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="px-1 text-sm text-muted" role="status">
        Показано: {visible.length} из {analysis.reviews.length}
      </p>

      {visible.length === 0 && (
        <div className="card p-8 text-center">
          <p className="text-muted">Под эти фильтры ничего не подходит.</p>
          <button
            type="button"
            className="btn-ghost mt-4"
            onClick={() => onFilter({ themeId: null, sentiment: null, query: "" })}
          >
            Сбросить фильтры
          </button>
        </div>
      )}

      <ul className="space-y-2">
        {analysis.reviews.map((review, index) => {
          const shown = visible.some((item) => item.index === index);
          const expanded = open.has(index);
          if (!shown && !expanded) return null;
          return (
            <li key={index} className="card p-4" hidden={!shown}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                <span>№{index + 1}</span>
                <span className="flex items-center gap-1.5">
                  <SentimentDot sentiment={review.sentiment} />
                  {SENTIMENT_LABELS[review.sentiment]}
                </span>
                {review.rating !== null && <span>Оценка: {review.rating}/5</span>}
                {review.themeIds.map((id) => (
                  <span key={id} className="rounded-full bg-soft px-2 py-0.5">
                    {themeNames.get(id) ?? id}
                  </span>
                ))}
              </div>
              <p className="mt-2 break-words">{review.text}</p>
              <button
                type="button"
                className="chip mt-3"
                aria-expanded={expanded}
                onClick={() => toggle(index)}
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                {expanded ? "Скрыть ответ" : "Ответить с AI"}
              </button>
              {expanded && <ReplyPanel review={review.text} sentiment={review.sentiment} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
