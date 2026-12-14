import { addDays, isoToDayNumber } from './hijri';

/** Hari dianggap "aktif" jika minimal separuh tugas hari itu selesai. */
export const STREAK_MIN_RATIO = 0.5;

export function activeThreshold(total: number): number {
  return Math.ceil(total * STREAK_MIN_RATIO);
}

export function isActiveDay(done: number, total: number): boolean {
  return total > 0 && done >= activeThreshold(total);
}

export interface StreakResult {
  current: number;
  longest: number;
  lastActive: string | null;
}

/**
 * Hitung streak dari kumpulan tanggal Masehi aktif ('YYYY-MM-DD').
 * Streak berjalan tetap hidup jika hari ini belum aktif tetapi kemarin aktif.
 */
export function computeStreaks(activeDates: Iterable<string>, todayIso: string): StreakResult {
  const set = new Set(activeDates);
  if (set.size === 0) return { current: 0, longest: 0, lastActive: null };

  const sorted = [...set].sort();

  let longest = 0;
  let run = 0;
  let prev: number | null = null;
  for (const iso of sorted) {
    const n = isoToDayNumber(iso);
    run = prev !== null && n === prev + 1 ? run + 1 : 1;
    if (run > longest) longest = run;
    prev = n;
  }

  let cursor = set.has(todayIso) ? todayIso : addDays(todayIso, -1);
  let current = 0;
  while (set.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  return { current, longest, lastActive: sorted[sorted.length - 1] ?? null };
}
