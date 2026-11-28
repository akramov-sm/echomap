import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { InlineScript } from "@/components/inline-script";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: { default: "EchoMap — голос клиента, понятный с первого взгляда", template: "%s · EchoMap" },
  description:
    "AI-анализ отзывов для CX-команд: темы, тональность, ответы клиентам и чат с отзывами.",
};

const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("echomap:theme")}catch(e){}if(t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${inter.variable} antialiased`} suppressHydrationWarning>
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
