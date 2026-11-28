import { analysisSchema, LIMITS, type Analysis } from "./types";

export const STORAGE_KEY = "echomap:analyses:v1";
const CHANGE_EVENT = "echomap:storage";
const EMPTY: Analysis[] = [];

let cachedRaw: string | null = null;
let cached: Analysis[] = EMPTY;

/** Разбирает сохранённые данные, пропуская повреждённые записи. */
export function decodeAnalyses(raw: string | null): Analysis[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    return data.flatMap((item) => {
      const parsed = analysisSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    });
  } catch {
    return EMPTY;
  }
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Снимок для useSyncExternalStore: ссылка меняется только вместе с данными. */
export function getAnalyses(): Analysis[] {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = decodeAnalyses(raw);
  }
  return cached;
}

export function subscribeAnalyses(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function write(analyses: Analysis[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(analyses));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Бросает исключение, если браузер не даёт сохранить данные. */
export function saveAnalysis(analysis: Analysis): void {
  const others = getAnalyses().filter((item) => item.id !== analysis.id);
  write([analysis, ...others].slice(0, LIMITS.maxStoredAnalyses));
}

export function deleteAnalysis(id: string): void {
  write(getAnalyses().filter((item) => item.id !== id));
}
