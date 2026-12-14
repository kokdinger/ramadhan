import { useState } from 'react';
import KhatamChart from '../components/KhatamChart';
import KhatamLogForm from '../components/KhatamLogForm';
import KhatamSetupForm from '../components/KhatamSetupForm';
import KhatamTargetCard from '../components/KhatamTargetCard';
import ProgressRing from '../components/ProgressRing';
import Spinner from '../components/Spinner';
import { useKhatam } from '../hooks/useKhatam';
import { formatShortID } from '../lib/hijri';
import { juzOfPage, TOTAL_PAGES } from '../lib/khatam';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';

export default function KhatamPage() {
  const k = useKhatam();
  const [showAll, setShowAll] = useState(false);

  if (k.loading) return <Spinner label="Memuat target khatam…" />;

  if (k.loadError || !k.settings) {
    return (
      <div className="px-4 py-10 text-center">
        <p role="alert" className="mb-3 text-sm">Gagal memuat data: {k.loadError ?? 'pengaturan tidak ditemukan'}</p>
        <button type="button" onClick={k.reload} className="min-h-[44px] rounded-lg bg-zamrud-700 px-4 font-semibold text-white">
          Coba lagi
        </button>
      </div>
    );
  }

  // Belum mengatur khatam
  if (!k.mulai || !k.plan) {
    return (
      <div className="space-y-4 px-4 pb-6 pt-2">
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Mulai target khatam</h2>
        <p className="text-sm opacity-70">
          Pilih berapa hari Anda ingin khatam dan kapan mulai. Tanggal mulai bawaan adalah 1 Ramadan.
        </p>
        <div className={card}>
          <KhatamSetupForm
            defaultStart={k.defaultStart}
            defaultDays={k.targetDays}
            submitLabel="Mulai khatam"
            onSave={k.saveSettings}
          />
        </div>
      </div>
    );
  }

  const plan = k.plan;
  const history = [...k.activeLogs].reverse();
  const shown = showAll ? history : history.slice(0, 8);
  const summary = `Grafik progres khatam: posisi halaman ${k.posNow} dari ${TOTAL_PAGES}, hari ke-${plan.dayIndex} dari ${plan.targetDays}.`;

  return (
    <div className="space-y-5 px-4 pb-6">
      <header className="flex items-center gap-4 pt-2">
        <ProgressRing
          value={k.posNow / TOTAL_PAGES}
          label={`${Math.floor((k.posNow / TOTAL_PAGES) * 100)}%`}
          sublabel={`hal. ${k.posNow}/${TOTAL_PAGES}`}
        />
        <div>
          <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">
            {k.posNow > 0 ? `Juz ${juzOfPage(k.posNow)}` : 'Belum mulai membaca'}
          </h2>
          <p className="text-sm opacity-70">Target {plan.targetDays} hari · mulai {formatShortID(k.mulai)}</p>
        </div>
      </header>

      <KhatamTargetCard plan={plan} mulai={k.mulai} />

      {k.actionError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {k.actionError}
        </p>
      )}

      {plan.state !== 'selesai' && (
        <section className={card} aria-label="Catat bacaan">
          <h3 className="mb-3 font-semibold">Catat bacaan</h3>
          <KhatamLogForm posNow={k.posNow} mulai={k.mulai} today={k.today} onSubmit={k.addLog} />
        </section>
      )}

      <section className={card} aria-label="Grafik progres">
        <h3 className="mb-2 font-semibold">Progres</h3>
        {plan.state === 'belum_mulai' ? (
          <p className="text-sm opacity-70">Grafik muncul setelah tanggal mulai.</p>
        ) : (
          <KhatamChart targetDays={plan.targetDays} series={k.series} summary={summary} />
        )}
      </section>

      <section className={card} aria-label="Riwayat">
        <h3 className="mb-2 font-semibold">Riwayat bacaan</h3>
        {history.length === 0 ? (
          <p className="text-sm opacity-70">Belum ada catatan. Mulailah dengan satu halaman.</p>
        ) : (
          <>
            <ul className="divide-y divide-zinc-100 dark:divide-zamrud-800">
              {shown.map((l) => (
                <li key={l.id} className="flex min-h-[48px] items-center justify-between gap-3">
                  <span className="text-sm">
                    <strong>Hal. {l.halaman}</strong> · Juz {l.juz}
                    {l.ayat !== null && ` · ayat ${l.ayat}`}
                    <span className="ml-2 opacity-60">{formatShortID(l.log_date)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void k.removeLog(l.id)}
                    aria-label={`Hapus catatan halaman ${l.halaman}`}
                    className="min-h-[44px] rounded-lg px-3 text-sm text-red-600 dark:text-red-300"
                  >
                    Hapus
                  </button>
                </li>
              ))}
            </ul>
            {history.length > 8 && (
              <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-2 min-h-[44px] text-sm font-semibold text-zamrud-700 underline dark:text-emas-400">
                {showAll ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${history.length})`}
              </button>
            )}
          </>
        )}
      </section>

      <details className={card}>
        <summary className="min-h-[44px] cursor-pointer font-semibold leading-[44px]">Pengaturan target</summary>
        <div className="mt-3 space-y-4">
          <KhatamSetupForm
            defaultStart={k.mulai}
            defaultDays={k.targetDays}
            submitLabel="Simpan pengaturan"
            onSave={k.saveSettings}
          />
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Mulai khatam baru hari ini? Riwayat lama tetap tersimpan tetapi tidak dihitung.')) {
                void k.saveSettings({ targetDays: k.targetDays, mulai: k.today });
              }
            }}
            className="min-h-[44px] w-full rounded-lg border border-zinc-300 px-4 text-sm font-semibold dark:border-zamrud-700"
          >
            Mulai khatam baru (hari ini)
          </button>
        </div>
      </details>
    </div>
  );
}
