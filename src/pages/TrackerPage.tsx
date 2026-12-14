import { useState } from 'react';
import CustomTrackers from '../components/CustomTrackers';
import HijriCalendar from '../components/HijriCalendar';
import ProgressRing from '../components/ProgressRing';
import Spinner from '../components/Spinner';
import StreakCard from '../components/StreakCard';
import TaskChecklist from '../components/TaskChecklist';
import { useTracker } from '../hooks/useTracker';
import { formatGregorianID, toHijri } from '../lib/hijri';

export default function TrackerPage() {
  const t = useTracker();
  const [viewIdx, setViewIdx] = useState<number | null>(null);

  if (t.loading) return <Spinner label="Memuat tracker…" />;

  if (t.loadError || !t.months) {
    return (
      <div className="px-4 py-10 text-center">
        <p role="alert" className="mb-3 text-sm">
          Gagal memuat data: {t.loadError ?? 'kalender tidak tersedia'}
        </p>
        <button
          type="button"
          onClick={t.reload}
          className="min-h-[44px] rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800"
        >
          Coba lagi
        </button>
      </div>
    );
  }

  const months = t.months;
  const todayHijri = toHijri(t.today, months);
  const todayIdx = todayHijri
    ? months.findIndex((m) => m.year === todayHijri.year && m.month === todayHijri.month)
    : -1;
  const idx = Math.min(months.length - 1, Math.max(0, viewIdx ?? (todayIdx >= 0 ? todayIdx : 0)));
  const entry = months[idx];

  const done = t.tasks.filter((task) => t.doneMap[task.id]).length;
  const total = t.tasks.length;
  const isToday = t.selectedDate === t.today;

  return (
    <div className="space-y-5 px-4 pb-6">
      <header className="flex items-center gap-4 pt-2">
        <ProgressRing
          value={total > 0 ? done / total : 0}
          label={t.hijri ? `${done}/${total}` : '–'}
          sublabel="tugas"
        />
        <div className="flex-1">
          {t.hijri ? (
            <>
              <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">
                {t.hijri.day} {t.hijri.monthName} {t.hijri.year} H
              </h2>
              <p className="text-sm opacity-70">{formatGregorianID(t.selectedDate)}</p>
              {!t.hijri.confirmed && (
                <p className="text-xs text-emas-600 dark:text-emas-400">tanggal Hijriah masih estimasi</p>
              )}
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold">{formatGregorianID(t.selectedDate)}</h2>
              <p className="text-sm opacity-70">Di luar cakupan kalender Hijriah yang tersedia.</p>
            </>
          )}
          {!isToday && (
            <button
              type="button"
              onClick={() => t.selectDate(t.today)}
              className="mt-1 min-h-[44px] rounded-lg text-sm font-semibold text-zamrud-700 underline dark:text-emas-400"
            >
              Kembali ke hari ini
            </button>
          )}
        </div>
      </header>

      <StreakCard current={t.streak.current} longest={t.streak.longest} />

      {t.saveError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"
        >
          <span>{t.saveError}</span>
          <button type="button" onClick={t.dismissSaveError} className="min-h-[44px] px-2 font-semibold">
            Tutup
          </button>
        </div>
      )}

      {t.hijri ? (
        <>
          {t.isFuture && <p className="text-sm opacity-70">Hari ini belum tiba, tugas belum bisa dicentang.</p>}
          <TaskChecklist tasks={t.tasks} done={t.doneMap} onToggle={(id) => void t.toggle(id)} disabled={t.isFuture} />
        </>
      ) : (
        <p className="rounded-lg bg-zinc-100 p-4 text-sm dark:bg-zamrud-900">
          Tanggal ini belum ada di tabel kalender Hijriah, jadi tugas tidak bisa dicatat. Pilih tanggal di kalender
          bawah.
        </p>
      )}

      <CustomTrackers doneMap={t.doneMap} onToggle={(id) => void t.toggle(id)} disabled={!t.hijri || t.isFuture} />

      {entry && (
        <HijriCalendar
          entry={entry}
          today={t.today}
          selected={t.selectedDate}
          onSelect={t.selectDate}
          statFor={t.statFor}
          onPrev={idx > 0 ? () => setViewIdx(idx - 1) : undefined}
          onNext={idx < months.length - 1 ? () => setViewIdx(idx + 1) : undefined}
        />
      )}

      <p className="text-xs opacity-60">
        Hari dihitung aktif untuk streak jika minimal separuh tugas hari itu selesai.
      </p>
    </div>
  );
}
