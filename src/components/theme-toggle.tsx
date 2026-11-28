"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("echomap:theme", dark ? "dark" : "light");
    } catch {
      // Хранилище недоступно: тема действует до перезагрузки.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn-ghost size-10 px-0"
      aria-label="Переключить тему"
      title="Переключить тему"
    >
      <Moon className="size-4 dark:hidden" aria-hidden="true" />
      <Sun className="hidden size-4 dark:block" aria-hidden="true" />
    </button>
  );
}
