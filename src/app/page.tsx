import { ArrowRight, BarChart3, MessageCircleQuestion, Reply } from "lucide-react";
import Link from "next/link";
import { EchoRings } from "@/components/echo-rings";
import { SentimentBar } from "@/components/sentiment";

const FEATURES = [
  {
    icon: BarChart3,
    title: "Темы и тональность",
    text: "AI группирует отзывы и показывает, что болит сильнее всего.",
  },
  {
    icon: Reply,
    title: "Ответы клиентам",
    text: "Черновик на языке клиента в дружелюбном, деловом или извиняющемся тоне.",
  },
  {
    icon: MessageCircleQuestion,
    title: "Чат с отзывами",
    text: "Спросите обычными словами и получите ответ со ссылками на отзывы.",
  },
];

const PREVIEW_THEMES = [
  { name: "Доставка", positive: 4, neutral: 3, negative: 14 },
  { name: "Вкус кофе", positive: 13, neutral: 2, negative: 1 },
  { name: "Оплата", positive: 1, neutral: 2, negative: 7 },
];

export default function LandingPage() {
  return (
    <main className="flex-1 overflow-x-clip">
      <section className="relative mx-auto max-w-4xl px-4 pt-20 pb-16 text-center sm:pt-28">
        <EchoRings className="absolute top-1/2 left-1/2 -z-10 w-[min(92vw,44rem)] -translate-1/2" />
        <p className="text-sm font-medium text-accent">AI для команд поддержки и CX</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          Голос клиента. <span className="text-aurora">Понятный с первого взгляда.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-pretty text-muted">
          Вставьте отзывы или загрузите CSV. EchoMap найдёт темы, оценит настроение и поможет
          ответить.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/app" className="btn-primary">
            Начать анализ <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <a href="#features" className="btn-ghost">
            Что умеет
          </a>
        </div>
        <p className="mt-4 text-sm text-muted">Без регистрации. Есть демо-данные.</p>
      </section>

      <section aria-label="Пример отчёта" className="mx-auto max-w-5xl px-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="card p-6 md:col-span-2">
            <p className="text-sm text-muted">Пример вывода AI</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight">
              Кофе любят, но доставка подводит
            </p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted">Индекс настроения</p>
            <p className="text-aurora mt-1 text-5xl font-semibold tabular-nums">+18</p>
          </div>
          <div className="card p-6 md:col-span-3">
            <ul className="space-y-4">
              {PREVIEW_THEMES.map((theme) => (
                <li
                  key={theme.name}
                  className="grid grid-cols-[6.5rem_1fr] items-center gap-3 text-sm"
                >
                  <span className="font-medium">{theme.name}</span>
                  <SentimentBar counts={theme} total={21} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-20">
        <h2 className="text-center text-3xl font-semibold tracking-tight">
          От потока отзывов к действиям
        </h2>
        <div className="mt-8 grid gap-3 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className="card p-6 transition-colors hover:border-accent/50">
              <Icon className="size-6 text-accent" aria-hidden="true" />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">
        Анализы хранятся только в вашем браузере. Тексты отзывов отправляются в Gemini API для
        обработки.
      </footer>
    </main>
  );
}
