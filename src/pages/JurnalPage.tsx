import { useState } from 'react';
import { Link } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { useTadabbur } from '../hooks/useTadabbur';
import { formatAyatRef, TADABBUR_DAYS } from '../lib/tadabbur';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
}

export default function JurnalPage() {
  // useTadabbur memuat konten (untuk rujukan ayat) dan jurnal sekaligus.
  const t = useTadabbur();
  const journal = t.journal;
  const [error, setError] = useState<string | null>(null);

  if (t.loading) return <Spinner label="Memuat jurnal…" />;

  if (t.error) {
    return (
      <div className="px-4 py-10 text-center">
        <p role="alert" className="mb-3 text-sm">Gagal memuat jurnal: {t.error}</p>
        <button type="button" onClick={t.reload} className="min-h-[44px] rounded-lg bg-zamrud-700 px-4 font-semibold text-white">Coba lagi</button>
      </div>
    );
  }

  async function remove(day: number) {
    if (!window.confirm(`Hapus refleksi hari ke-${day}? Tindakan ini tidak bisa dibatalkan.`)) return;
    setError(null);
    const msg = await journal.remove(day);
    if (msg) setError(msg);
  }

  return (
    <div className="space-y-4 px-4 pb-6 pt-2">
      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Jurnal refleksi</h2>
        <p className="text-sm opacity-70">{journal.entries.length} dari {TADABBUR_DAYS} hari sudah direfleksikan.</p>
      </header>

      {journal.entries.length > 0 && (
        <Link to="/jurnal/cetak" className="flex min-h-[44px] items-center justify-center rounded-lg border border-zinc-300 px-4 text-sm font-semibold dark:border-zamrud-700">
          Ekspor ke PDF
        </Link>
      )}

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}

      {journal.entries.length === 0 ? (
        <div className={card}>
          <p className="font-semibold">Belum ada refleksi</p>
          <p className="mb-3 text-sm opacity-70">Tulis refleksi pertama Anda dari halaman Tadabbur.</p>
          <Link to="/tadabbur" className="inline-flex min-h-[44px] items-center font-semibold text-zamrud-700 underline dark:text-emas-400">Mulai tadabbur</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {journal.entries.map((e) => {
            const day = t.days?.[e.day_number - 1];
            const ref = day ? formatAyatRef(day) : '';
            return (
              <li key={e.day_number} className={card}>
                <div className="mb-1 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">Hari ke-{e.day_number}{ref && ` · ${ref}`}</p>
                    <p className="text-xs opacity-60">{formatDate(e.created_at)}</p>
                  </div>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed">{e.reflection}</p>
                <div className="mt-2 flex gap-1">
                  <Link to={`/tadabbur?hari=${e.day_number}`} className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-semibold text-zamrud-700 dark:text-emas-400">Ubah</Link>
                  <button type="button" onClick={() => void remove(e.day_number)} className="min-h-[44px] rounded-lg px-3 text-sm text-red-600 dark:text-red-300">Hapus</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
