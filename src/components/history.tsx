"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { countSentiments } from "@/lib/stats";
import { deleteAnalysis } from "@/lib/storage";
import { useAnalyses } from "@/lib/use-analyses";
import { SentimentBar } from "./sentiment";

export function History() {
  const analyses = useAnalyses();
  const [confirming, setConfirming] = useState<string | null>(null);

  return (
    <section className="card p-5" aria-labelledby="history-title">
      <h2 id="history-title" className="font-semibold">
        История
      </h2>
      {analyses === null ? (
        <p className="mt-3 text-sm text-muted">Загрузка…</p>
      ) : analyses.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          Здесь появятся ваши анализы. Они хранятся только в этом браузере.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {analyses.map((analysis) => (
            <li key={analysis.id} className="py-3">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/app/analysis/${analysis.id}`} className="min-w-0 flex-1 group">
                  <p className="truncate text-sm font-medium group-hover:text-accent">
                    {analysis.title}
                  </p>
                  <p className="text-xs text-muted">
                    {new Date(analysis.createdAt).toLocaleDateString("ru-RU")} · отзывов:{" "}
                    {analysis.reviews.length}
                  </p>
                </Link>
                {confirming !== analysis.id && (
                  <button
                    type="button"
                    className="cursor-pointer rounded-lg p-2 text-muted hover:bg-soft hover:text-danger"
                    onClick={() => setConfirming(analysis.id)}
                    aria-label={`Удалить «${analysis.title}»`}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              {confirming === analysis.id ? (
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <span className="mr-auto text-muted">Удалить навсегда?</span>
                  <button type="button" className="chip" onClick={() => setConfirming(null)}>
                    Отмена
                  </button>
                  <button
                    type="button"
                    className="chip text-danger"
                    onClick={() => deleteAnalysis(analysis.id)}
                  >
                    Удалить
                  </button>
                </div>
              ) : (
                <div className="mt-2">
                  <SentimentBar
                    counts={countSentiments(analysis.reviews)}
                    total={analysis.reviews.length}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
