import { addDays, weekdayOf, type HijriMonthEntry } from '../lib/hijri';
import { isActiveDay } from '../lib/streak';
import type { DayStat } from '../hooks/useTracker';

interface Props {
  entry: HijriMonthEntry;
  today: string;
  selected: string;
  onSelect: (iso: string) => void;
  statFor: (iso: string) => DayStat | null;
  onPrev?: () => void;
  onNext?: () => void;
}

const WEEKDAYS = ['Ahd', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function statClass(stat: DayStat | null): string {
  if (!stat || stat.done === 0) return 'bg-transparent';
  if (stat.done >= stat.total) return 'bg-zamrud-600 text-white';
  if (isActiveDay(stat.done, stat.total)) return 'bg-zamrud-200 text-zamrud-900';
  return 'bg-zamrud-50 dark:bg-zamrud-900';
}

export default function HijriCalendar({ entry, today, selected, onSelect, statFor, onPrev, onNext }: Props) {
  const lead = weekdayOf(entry.startGregorian);
  const days = Array.from({ length: entry.length }, (_, i) => {
    const iso = addDays(entry.startGregorian, i);
    return { hijriDay: i + 1, iso, gregDay: Number(iso.slice(8, 10)) };
  });

  return (
    <section aria-label={`Kalender ${entry.name} ${entry.year} H`}>
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={onPrev}
          disabled={!onPrev}
          aria-label="Bulan sebelumnya"
          className="min-h-[44px] min-w-[44px] rounded-lg text-lg disabled:opacity-30"
        >
          ‹
        </button>
        <div className="text-center">
          <h3 className="font-semibold">
            {entry.name} {entry.year} H
          </h3>
          {!entry.confirmed && <p className="text-xs text-emas-600 dark:text-emas-400">tanggal masih estimasi</p>}
        </div>
        <button
          type="button"
          onClick={onNext}
          disabled={!onNext}
          aria-label="Bulan berikutnya"
          className="min-h-[44px] min-w-[44px] rounded-lg text-lg disabled:opacity-30"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs opacity-60">
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`kosong-${i}`} />
        ))}
        {days.map((d) => {
          const stat = statFor(d.iso);
          const future = d.iso > today;
          const isToday = d.iso === today;
          const isSelected = d.iso === selected;
          return (
            <button
              key={d.iso}
              type="button"
              disabled={future}
              onClick={() => onSelect(d.iso)}
              aria-pressed={isSelected}
              aria-label={`${d.hijriDay} ${entry.name} ${entry.year} H, tanggal ${d.gregDay} Masehi${
                stat ? `, ${stat.done} dari ${stat.total} tugas selesai` : ''
              }`}
              className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg text-sm transition-colors disabled:opacity-35 ${statClass(stat)} ${
                isToday ? 'ring-2 ring-emas-500' : ''
              } ${isSelected ? 'outline outline-2 outline-offset-1 outline-zamrud-700 dark:outline-zamrud-300' : ''}`}
            >
              <span className="font-semibold leading-none">{d.hijriDay}</span>
              <span className="text-[10px] leading-none opacity-60">{d.gregDay}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-xs opacity-60">Angka besar: tanggal Hijriah. Angka kecil: tanggal Masehi.</p>
    </section>
  );
}
