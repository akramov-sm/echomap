import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <defs>
              <linearGradient id="logo" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#5e5ce6" />
                <stop offset="0.55" stopColor="#bf5af2" />
                <stop offset="1" stopColor="#ff6482" />
              </linearGradient>
            </defs>
            <g fill="none" stroke="url(#logo)" strokeWidth="1.8">
              <circle cx="11" cy="11" r="9.5" opacity="0.45" />
              <circle cx="11" cy="11" r="5.5" />
            </g>
            <circle cx="11" cy="11" r="2" fill="url(#logo)" />
          </svg>
          EchoMap
        </Link>
        <nav className="flex items-center gap-2" aria-label="Основная навигация">
          <ThemeToggle />
          <Link href="/app" className="btn-ghost">
            Анализы
          </Link>
        </nav>
      </div>
    </header>
  );
}
