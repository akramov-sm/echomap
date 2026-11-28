"use client";

import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import { toCsv, toMarkdown } from "@/lib/export";
import type { ReviewFilter } from "@/lib/stats";
import type { Analysis } from "@/lib/types";
import { useAnalyses } from "@/lib/use-analyses";
import { ChatPanel } from "./chat-panel";
import { Overview } from "./overview";
import { ReviewList } from "./review-list";

const TABS = [
  { id: "overview", label: "Обзор" },
  { id: "reviews", label: "Отзывы и ответы" },
  { id: "chat", label: "Чат" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const NO_FILTER: ReviewFilter = { themeId: null, sentiment: null, query: "" };

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function fileName(analysis: Analysis, extension: string): string {
  const base = analysis.title.replace(/[\\/:*?"<>|\s]+/g, " ").trim() || "echomap";
  return `${base}.${extension}`;
}

export function AnalysisView({ id }: { id: string }) {
  const analyses = useAnalyses();
  const [tab, setTab] = useState<TabId>("overview");
  const [filter, setFilter] = useState<ReviewFilter>(NO_FILTER);

  if (analyses === null) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <p role="status" className="text-muted">
          Загрузка отчёта…
        </p>
      </main>
    );
  }

  const analysis = analyses.find((item) => item.id === id);
  if (!analysis) {
    return (
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold">Отчёт не найден</h1>
        <p className="mt-2 text-muted">
          Он удалён или был создан в другом браузере: анализы хранятся локально.
        </p>
        <Link href="/app" className="btn-primary mt-6">
          К анализам
        </Link>
      </main>
    );
  }

  function openReviews(patch: Partial<ReviewFilter>) {
    setFilter({ ...NO_FILTER, ...patch });
    setTab("reviews");
    window.scrollTo({ top: 0 });
  }

  function onTabKey(event: KeyboardEvent, index: number) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = TABS[(index + step + TABS.length) % TABS.length].id;
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <Link
        href="/app"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Все анализы
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words sm:text-3xl">
          {analysis.title}
        </h1>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() =>
              download(
                fileName(analysis, "csv"),
                `﻿${toCsv(analysis)}`,
                "text/csv;charset=utf-8",
              )
            }
          >
            <Download className="size-4" aria-hidden="true" /> CSV
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() =>
              download(
                fileName(analysis, "md"),
                toMarkdown(analysis),
                "text/markdown;charset=utf-8",
              )
            }
          >
            <Download className="size-4" aria-hidden="true" /> Markdown
          </button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Разделы отчёта"
        className="my-5 flex gap-1 overflow-x-auto rounded-full border border-line bg-card p-1 sm:w-fit"
      >
        {TABS.map((item, index) => (
          <button
            key={item.id}
            id={`tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`panel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            className="flex-1 cursor-pointer rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap text-muted transition-colors aria-selected:bg-ink aria-selected:text-bg sm:flex-none"
            onClick={() => setTab(item.id)}
            onKeyDown={(event) => onTabKey(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Панели не размонтируются, чтобы не терять черновики ответов и чат. */}
      {TABS.map((item) => (
        <div
          key={item.id}
          id={`panel-${item.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${item.id}`}
          hidden={tab !== item.id}
          className="animate-rise"
        >
          {item.id === "overview" && <Overview analysis={analysis} onOpenReviews={openReviews} />}
          {item.id === "reviews" && (
            <ReviewList analysis={analysis} filter={filter} onFilter={setFilter} />
          )}
          {item.id === "chat" && <ChatPanel analysis={analysis} />}
        </div>
      ))}
    </main>
  );
}
