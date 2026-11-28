"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { errorMessage, postStream } from "@/lib/client";
import { TONE_LABELS, TONES, type Sentiment, type Tone } from "@/lib/types";

export function ReplyPanel({ review, sentiment }: { review: string; sentiment: Sentiment }) {
  const [tone, setTone] = useState<Tone>(sentiment === "negative" ? "apology" : "friendly");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  async function generate() {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setBusy(true);
    setError(null);
    setCopied(false);
    setDraft("");
    try {
      await postStream("/api/reply", { review, tone }, setDraft, current.signal);
    } catch (caught) {
      if (!current.signal.aborted) setError(errorMessage(caught));
    } finally {
      if (controller.current === current) setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setError("Не удалось скопировать. Выделите текст и скопируйте вручную.");
    }
  }

  return (
    <div className="mt-3 animate-rise space-y-3 rounded-xl border border-line bg-soft p-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Тон ответа">
        {TONES.map((item) => (
          <button
            key={item}
            type="button"
            className="chip"
            aria-pressed={tone === item}
            onClick={() => setTone(item)}
          >
            {TONE_LABELS[item]}
          </button>
        ))}
      </div>

      {(draft || busy) && (
        <textarea
          className="field min-h-32 resize-y"
          aria-label="Черновик ответа"
          aria-busy={busy}
          readOnly={busy}
          value={draft}
          placeholder="AI пишет ответ…"
          onChange={(event) => {
            setDraft(event.target.value);
            setCopied(false);
          }}
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {busy ? (
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              controller.current?.abort();
              setBusy(false);
            }}
          >
            Остановить
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={generate}>
            {draft ? "Переписать" : "Сгенерировать ответ"}
          </button>
        )}
        {draft && !busy && (
          <button type="button" className="btn-ghost" onClick={copy}>
            {copied ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            {copied ? "Скопировано" : "Копировать"}
          </button>
        )}
      </div>
    </div>
  );
}
