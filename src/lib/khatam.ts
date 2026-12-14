import { isoToDayNumber } from './hijri';

/** Mushaf standar Madinah/Indonesia 604 halaman. */
export const TOTAL_PAGES = 604;

export function juzStartPage(juz: number): number {
  return juz <= 1 ? 1 : 2 + 20 * (juz - 1);
}

export function juzEndPage(juz: number): number {
  return juz >= 30 ? TOTAL_PAGES : juzStartPage(juz + 1) - 1;
}

export function juzOfPage(page: number): number {
  if (page <= 21) return 1;
  if (page >= 582) return 30;
  return Math.floor((page - 2) / 20) + 1;
}

export interface LogLike {
  log_date: string;
  halaman: number;
}

/** Posisi halaman tertinggi dari catatan bertanggal <= iso (0 jika belum ada). */
export function positionAsOf(logs: LogLike[], iso: string): number {
  let pos = 0;
  for (const l of logs) if (l.log_date <= iso && l.halaman > pos) pos = l.halaman;
  return pos;
}

export function daysBetween(fromIso: string, toIso: string): number {
  return isoToDayNumber(toIso) - isoToDayNumber(fromIso);
}

/** Posisi di akhir hari ke-1..lastDay sejak start; indeks 0 = 0 (awal). */
export function cumulativeSeries(logs: LogLike[], startIso: string, lastDay: number): number[] {
  const out = [0];
  for (let k = 1; k <= lastDay; k++) {
    const iso = new Date((isoToDayNumber(startIso) + k - 1) * 86_400_000).toISOString().slice(0, 10);
    out.push(positionAsOf(logs, iso));
  }
  return out;
}

export type PlanState = 'belum_mulai' | 'berjalan' | 'lewat_tenggat' | 'selesai';

export interface PlanInput {
  targetDays: number;
  startIso: string;
  todayIso: string;
  /** Posisi di akhir kemarin. */
  posBeforeToday: number;
  /** Posisi sekarang (termasuk bacaan hari ini). */
  posNow: number;
}

export interface Plan {
  state: PlanState;
  /** Hari ke-berapa sekarang (1 = hari pertama). */
  dayIndex: number;
  targetDays: number;
  /** Sisa halaman sampai khatam. */
  remaining: number;
  pagesToday: number;
  /** Jatah hari ini menurut jadwal awal (rata). */
  originalToday: number;
  /** Jatah hari ini setelah menyesuaikan ketertinggalan. */
  adaptiveToday: number;
  /** Yang masih harus dibaca hari ini. */
  leftToday: number;
  /** > 0 tertinggal dari jadwal awal (halaman), < 0 unggul. Diukur sampai kemarin. */
  behindBy: number;
  /** Jatah besok jika tidak membaca lagi hari ini. */
  adaptiveTomorrow: number | null;
  /** Hari tersisa termasuk hari ini. */
  daysLeft: number;
}

export function planFor(i: PlanInput): Plan {
  const N = Math.max(1, Math.round(i.targetDays));
  const expectedEnd = (k: number) => Math.ceil((TOTAL_PAGES * Math.min(Math.max(k, 0), N)) / N);
  const dayIndex = daysBetween(i.startIso, i.todayIso) + 1;
  const pagesToday = Math.max(0, i.posNow - i.posBeforeToday);
  const remaining = Math.max(0, TOTAL_PAGES - i.posNow);
  const base = { dayIndex, targetDays: N, remaining, pagesToday };

  if (i.posNow >= TOTAL_PAGES) {
    return { ...base, state: 'selesai', originalToday: 0, adaptiveToday: 0, leftToday: 0, behindBy: 0, adaptiveTomorrow: null, daysLeft: 0 };
  }
  if (dayIndex < 1) {
    const first = expectedEnd(1);
    return { ...base, state: 'belum_mulai', originalToday: first, adaptiveToday: first, leftToday: first, behindBy: 0, adaptiveTomorrow: null, daysLeft: N };
  }

  const daysLeft = N - dayIndex + 1;
  const behindBy = expectedEnd(dayIndex - 1) - i.posBeforeToday;

  if (daysLeft <= 0) {
    return { ...base, state: 'lewat_tenggat', originalToday: 0, adaptiveToday: TOTAL_PAGES - i.posBeforeToday, leftToday: remaining, behindBy, adaptiveTomorrow: null, daysLeft: 0 };
  }

  const before = TOTAL_PAGES - i.posBeforeToday;
  const adaptiveToday = Math.min(before, Math.ceil(before / daysLeft));
  const leftToday = Math.max(0, Math.min(TOTAL_PAGES, i.posBeforeToday + adaptiveToday) - i.posNow);
  const adaptiveTomorrow = daysLeft > 1 ? Math.ceil(remaining / (daysLeft - 1)) : null;

  return {
    ...base,
    state: 'berjalan',
    originalToday: expectedEnd(dayIndex) - expectedEnd(dayIndex - 1),
    adaptiveToday,
    leftToday,
    behindBy,
    adaptiveTomorrow,
    daysLeft,
  };
}
