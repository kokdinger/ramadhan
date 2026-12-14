import type { ReactNode } from 'react';

export default function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-6 text-center">
        <p className="font-arab text-3xl text-emas-500" lang="ar" dir="rtl">
          بسم الله
        </p>
        <h1 className="mt-1 text-xl font-bold text-zamrud-800 dark:text-zamrud-200">
          Ramadan &amp; Tadabbur 30 Hari
        </h1>
        <p className="text-sm opacity-70">Khatam terukur, tadabbur terpahami.</p>
      </div>
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800">
        <h2 className="mb-4 text-lg font-semibold">{title}</h2>
        {children}
      </section>
    </main>
  );
}
