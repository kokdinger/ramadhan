import type { TadabburDay } from './content';

export const TADABBUR_DAYS = 30;
export const RAMADAN_MONTH_NUMBER = 9;

/** Baca parameter ?hari=N; null jika tidak valid. */
export function parseDayParam(value: string | null): number | null {
  if (value === null || !/^\d{1,2}$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 && n <= TADABBUR_DAYS ? n : null;
}

/**
 * Hari bawaan: saat Ramadan = tanggal Hijriah hari ini (maks. 30);
 * di luar Ramadan = hari pertama yang belum direfleksikan (semua selesai -> hari 1).
 */
export function defaultTadabburDay(
  hijriToday: { month: number; day: number } | null,
  reflectedDays: ReadonlySet<number>,
): number {
  if (hijriToday && hijriToday.month === RAMADAN_MONTH_NUMBER) {
    return Math.min(TADABBUR_DAYS, Math.max(1, hijriToday.day));
  }
  for (let n = 1; n <= TADABBUR_DAYS; n++) if (!reflectedDays.has(n)) return n;
  return 1;
}

export function hasContent(d: TadabburDay): boolean {
  return d.ayat.arab.trim().length > 0;
}

export function formatAyatRef(d: TadabburDay): string {
  if (!d.ayat.surah.trim()) return '';
  return d.ayat.ayat_number > 0 ? `QS. ${d.ayat.surah}: ${d.ayat.ayat_number}` : `QS. ${d.ayat.surah}`;
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const MAX_REFLECTION_LENGTH = 5000;
