# SPEC — EchoMap

## 1. Стек

| Слой | Технология |
| --- | --- |
| Фреймворк | Next.js 16 (App Router), React 19, TypeScript strict |
| Стили | Tailwind CSS 4, CSS-переменные для тем |
| Шрифт | Inter через `next/font` |
| Иконки | lucide-react |
| AI | Gemini `gemini-3.1-flash-lite` через `@google/genai` |
| Валидация | zod |
| CSV | papaparse |
| Тесты | Vitest (unit), Playwright (E2E) |
| Хостинг | Vercel |

## 2. Архитектура

```
Браузер ── localStorage (анализы)
   │
   ├─ POST /api/analyze ─┐
   ├─ POST /api/reply   ─┼─ Route Handlers (Node) ── Gemini API
   └─ POST /api/chat    ─┘        GEMINI_API_KEY только здесь
```

Сервер не хранит пользовательские данные.

## 3. Структура

```
src/
  app/                 страницы и API
  components/          UI-компоненты
  lib/                 чистая логика: типы, CSV, статистика, хранилище, экспорт
  server/              Gemini, лимиты, разбор запросов
tests/                 unit (Vitest)
e2e/                   Playwright
```

## 4. Страницы

| Путь | Назначение |
| --- | --- |
| `/` | Лендинг |
| `/app` | Новый анализ и история |
| `/app/analysis/[id]` | Дашборд, отзывы и ответы, чат |

## 5. API

Все запросы: `POST`, JSON, проверка zod, лимит запросов по IP. Ошибки: `{ "error": "текст на русском" }`.

### 5.1 `/api/analyze`
- Вход: `{ reviews: string[] }` (1–300, каждый 1–1000 символов).
- Шаг 1: по всем отзывам определяются темы, заголовок, резюме и цитаты.
- Шаг 2: отзывы размечаются пачками по 60 (тональность, темы).
- Выход: `{ headline, summary, themes: [{id, name, description}], labels: [{sentiment, themeIds}], quotes: [{reviewIndex, text}] }`.
- Используется структурированный вывод (JSON Schema); ответ повторно проверяется zod.

### 5.2 `/api/reply`
- Вход: `{ review, tone: "friendly"|"business"|"apology", company? }`.
- Выход: поток `text/plain`.

### 5.3 `/api/chat`
- Вход: `{ reviews: [{text, sentiment, themes}], messages: [{role, content}] }`.
- Выход: поток `text/plain`.

Коды: 400 (неверный ввод), 429 (лимит), 502 (ошибка Gemini), 503 (нет ключа).

## 6. Данные (вместо базы)

Ключ `echomap:analyses:v1` в localStorage:

```ts
type Analysis = {
  id: string;
  title: string;
  createdAt: string;
  headline: string;
  summary: string;
  themes: { id: string; name: string; description: string }[];
  quotes: { reviewIndex: number; text: string }[];
  reviews: {
    text: string;
    rating: number | null;
    sentiment: "positive" | "neutral" | "negative";
    themeIds: string[];
  }[];
};
```

Статистика не берётся из ответа модели, а считается в коде по разметке.
Индекс настроения = доля позитива − доля негатива, от −100 до 100.

## 7. Безопасность

- `GEMINI_API_KEY` только в серверном окружении; `.env*` в `.gitignore`.
- Отзывы передаются модели как данные; инструкция запрещает выполнять команды из них.
- Ответы модели выводятся как обычный текст, без HTML.
- Лимиты размера и частоты запросов (в памяти инстанса — базовая защита).
- CSV-экспорт защищён от формул-инъекций.

## 8. Переменные окружения

| Имя | Обязательна | Значение |
| --- | --- | --- |
| `GEMINI_API_KEY` | да | ключ из Google AI Studio |
| `GEMINI_MODEL` | нет | по умолчанию `gemini-3.1-flash-lite` |
