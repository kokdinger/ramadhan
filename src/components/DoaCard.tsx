import type { Doa } from '../lib/doa';

interface Props {
  doa: Doa;
  arabSize: string;
}

export default function DoaCard({ doa, arabSize }: Props) {
  return (
    <article className="rounded-xl bg-zamrud-50 p-4 dark:bg-zamrud-950">
      <h4 className="mb-2 text-sm font-semibold">{doa.judul}</h4>
      <p lang="ar" dir="rtl" className="font-arab text-center text-zamrud-900 dark:text-emas-300" style={{ fontSize: arabSize, lineHeight: 2 }}>
        {doa.arab}
      </p>
      <p className="mt-2 text-center text-sm italic opacity-80">{doa.latin}</p>
      <p className="mt-2 text-center text-sm">{doa.terjemah}</p>
      <p className="mt-2 text-center text-xs opacity-60">{doa.sumber}</p>
      {doa.catatan && <p className="mt-2 rounded-lg bg-white/70 p-2 text-xs dark:bg-zamrud-900">{doa.catatan}</p>}
    </article>
  );
}
