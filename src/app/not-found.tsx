import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Страница не найдена</h1>
      <Link href="/" className="btn-primary mt-6">
        На главную
      </Link>
    </main>
  );
}
