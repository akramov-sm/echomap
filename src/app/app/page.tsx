import type { Metadata } from "next";
import { History } from "@/components/history";
import { NewAnalysis } from "@/components/new-analysis";

export const metadata: Metadata = { title: "Анализы" };

export default function WorkspacePage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Новый анализ</h1>
      <p className="mt-1 text-muted">Добавьте отзывы, остальное сделает AI.</p>
      <div className="mt-6 grid items-start gap-3 lg:grid-cols-[2fr_1fr]">
        <NewAnalysis />
        <History />
      </div>
    </main>
  );
}
