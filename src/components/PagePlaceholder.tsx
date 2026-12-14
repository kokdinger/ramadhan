interface Props {
  title: string;
  fase: number;
}

export default function PagePlaceholder({ title, fase }: Props) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-2xl font-bold text-zamrud-700 dark:text-emas-400">{title}</h1>
      {fase > 0 && <p className="text-sm opacity-70">Dibangun pada Fase {fase}.</p>}
    </main>
  );
}
