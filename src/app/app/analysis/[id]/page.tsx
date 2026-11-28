import type { Metadata } from "next";
import { AnalysisView } from "@/components/analysis-view";

export const metadata: Metadata = { title: "Отчёт" };

export default async function AnalysisPage({ params }: PageProps<"/app/analysis/[id]">) {
  const { id } = await params;
  return <AnalysisView key={id} id={id} />;
}
