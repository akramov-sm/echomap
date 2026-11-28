"use client";

import { useSyncExternalStore } from "react";
import { getAnalyses, subscribeAnalyses } from "./storage";
import type { Analysis } from "./types";

/** `null` — данные ещё не прочитаны (серверный рендер и гидрация). */
export function useAnalyses(): Analysis[] | null {
  return useSyncExternalStore<Analysis[] | null>(subscribeAnalyses, getAnalyses, () => null);
}
