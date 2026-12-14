import { useState, type FormEvent } from 'react';
import { juzOfPage, TOTAL_PAGES } from '../lib/khatam';
import type { AddLogInput } from '../hooks/useKhatam';
import FormField from './FormField';

interface Props {
  posNow: number;
  mulai: string;
  today: string;
  onSubmit: (input: AddLogInput) => Promise<string | null>;
}

const CHIPS = [1, 5, 10, 20];

export default function KhatamLogForm({ posNow, mulai, today, onSubmit }: Props) {
  const [halaman, setHalaman] = useState('');
  const [ayat, setAyat] = useState('');
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const h = Number(halaman);
  const preview = Number.isInteger(h) && h >= 1 && h <= TOTAL_PAGES ? `Juz ${juzOfPage(h)}` : null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const msg = await onSubmit({
      date: date || today,
      halaman: h,
      ayat: ayat.trim() === '' ? null : Number(ayat),
    });
    setSaving(false);
    if (msg) {
      setError(msg);
      return;
    }
    setHalaman('');
    setAyat('');
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <p className="mb-2 text-sm opacity-70">
        Posisi terakhir: halaman <strong>{posNow}</strong>
        {posNow > 0 && ` (Juz ${juzOfPage(posNow)})`}
      </p>

      <FormField
        id="log-halaman"
        label="Sampai halaman"
        type="number"
        inputMode="numeric"
        min={1}
        max={TOTAL_PAGES}
        value={halaman}
        onChange={(e) => setHalaman(e.target.value)}
        hint={preview ?? undefined}
      />
      <div className="-mt-2 mb-4 flex flex-wrap gap-2">
        {CHIPS.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setHalaman(String(Math.min(TOTAL_PAGES, posNow + n)))}
            className="min-h-[44px] rounded-full border border-zinc-300 px-4 text-sm dark:border-zamrud-700"
          >
            +{n} hal
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField id="log-ayat" label="Ayat (opsional)" type="number" inputMode="numeric" min={1} value={ayat} onChange={(e) => setAyat(e.target.value)} />
        <FormField id="log-tanggal" label="Tanggal" type="date" min={mulai} max={today} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving || halaman === ''}
        className="min-h-[44px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60"
      >
        {saving ? 'Menyimpan…' : 'Catat bacaan'}
      </button>
    </form>
  );
}
