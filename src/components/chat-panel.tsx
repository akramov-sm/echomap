"use client";

import { ArrowUp, Square } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { errorMessage, postStream } from "@/lib/client";
import { LIMITS, type Analysis, type ChatMessage } from "@/lib/types";

const SUGGESTIONS = [
  "Что исправить в первую очередь?",
  "За что нас хвалят?",
  "Какие отзывы самые срочные?",
];

export function ChatPanel({ analysis }: { analysis: Analysis }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const busy = answer !== null;

  useEffect(() => () => controller.current?.abort(), []);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, answer]);

  async function ask(question: string) {
    const content = question.trim();
    if (!content || busy) return;

    const history: ChatMessage[] = [...messages, { role: "user", content }];
    const current = new AbortController();
    controller.current = current;
    setMessages(history);
    setInput("");
    setError(null);
    setAnswer("");

    const names = new Map(analysis.themes.map((theme) => [theme.id, theme.name]));
    let partial = "";
    try {
      const text = await postStream(
        "/api/chat",
        {
          reviews: analysis.reviews.map((review) => ({
            text: review.text,
            sentiment: review.sentiment,
            themes: review.themeIds.map((id) => (names.get(id) ?? id).slice(0, 100)).slice(0, 3),
          })),
          // Нечётное число сообщений: история всегда начинается и кончается вопросом.
          messages: history
            .slice(-(LIMITS.maxHistory - 1))
            .map((message) => ({ ...message, content: message.content.slice(0, 8000) })),
        },
        (value) => {
          partial = value;
          setAnswer(value);
        },
        current.signal,
      );
      setMessages([...history, { role: "assistant", content: text }]);
    } catch (caught) {
      if (current.signal.aborted && partial.trim()) {
        setMessages([...history, { role: "assistant", content: partial }]);
      } else {
        // Вопрос без ответа убираем из истории и возвращаем в поле ввода.
        setMessages(messages);
        setInput(content);
        if (!current.signal.aborted) setError(errorMessage(caught));
      }
    } finally {
      setAnswer(null);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(input);
  }

  return (
    <section className="card flex h-[min(70dvh,40rem)] min-h-96 flex-col" aria-label="Чат">
      <div ref={log} className="flex-1 space-y-3 overflow-y-auto p-4" role="log">
        {messages.length === 0 && !busy && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="font-medium">Спросите о ваших отзывах</p>
            <p className="mt-1 text-sm text-muted">
              AI отвечает только по этим данным: отзывов — {analysis.reviews.length}.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="chip"
                  onClick={() => void ask(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((message, i) => (
          <Bubble key={i} {...message} />
        ))}
        {busy && <Bubble role="assistant" content={answer || "Думаю…"} />}
      </div>

      {error && (
        <p role="alert" className="px-4 pb-2 text-sm text-danger">
          {error}
        </p>
      )}
      <form onSubmit={onSubmit} className="flex gap-2 border-t border-line p-3">
        <input
          className="field min-w-0 flex-1"
          aria-label="Ваш вопрос"
          placeholder="Ваш вопрос"
          value={input}
          maxLength={LIMITS.maxQuestionLength}
          onChange={(event) => setInput(event.target.value)}
        />
        {busy ? (
          <button
            type="button"
            className="btn-ghost size-11 shrink-0 px-0"
            aria-label="Остановить ответ"
            onClick={() => controller.current?.abort()}
          >
            <Square className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            className="btn-primary size-11 shrink-0 px-0"
            aria-label="Отправить"
            disabled={!input.trim()}
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
        )}
      </form>
    </section>
  );
}

function Bubble({ role, content }: ChatMessage) {
  const mine = role === "user";
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <p
        className={`max-w-[85%] animate-rise rounded-2xl px-4 py-2.5 text-sm break-words whitespace-pre-wrap ${
          mine ? "bg-ink text-bg" : "bg-soft"
        }`}
      >
        <span className="sr-only">{mine ? "Вы: " : "AI: "}</span>
        {content}
      </p>
    </div>
  );
}
