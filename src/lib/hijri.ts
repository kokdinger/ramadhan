// Konversi Masehi -> Hijriah berdasarkan tabel statis (Kemenag / sidang isbat),
// BUKAN algoritma. Tabel ada di /public/content/hijri-calendar.json.

export interface HijriMonthEntry {
  year: number;
  month: number; // 1-12
  name: string;
  startGregorian: string; // 'YYYY-MM-DD' = tanggal 1 bulan Hijriah tsb
  length: 29 | 30;
  confirmed: boolean; // true setelah ditetapkan sidang isbat
}

export interface HijriCalendarFile {
  source: string;
  months: HijriMonthEntry[];
}

export interface HijriDate {
  year: number;
  month: number;
  day: number;
  monthName: string;
  confirmed: boolean;
}

const DAY_MS = 86_400_000;

export function isoToDayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  if (y === undefined || m === undefined || d === undefined) {
    throw new Error(`Tanggal tidak valid: ${iso}`);
  }
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

export async function loadHijriCalendar(): Promise<HijriMonthEntry[]> {
  const res = await fetch('/content/hijri-calendar.json');
  if (!res.ok) throw new Error('Gagal memuat kalender Hijriah');
  const data = (await res.json()) as HijriCalendarFile;
  return data.months;
}

/** Tanggal lokal perangkat sebagai 'YYYY-MM-DD' (tanpa geser zona waktu). */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Mengembalikan null jika tanggal berada di luar cakupan tabel. */
export function toHijri(iso: string, months: HijriMonthEntry[]): HijriDate | null {
  const t = isoToDayNumber(iso);
  for (const m of months) {
    const start = isoToDayNumber(m.startGregorian);
    if (t >= start && t < start + m.length) {
      return {
        year: m.year,
        month: m.month,
        day: t - start + 1,
        monthName: m.name,
        confirmed: m.confirmed,
      };
    }
  }
  return null;
}

/** Kunci untuk kolom daily_progress.hijri_date, mis. '1448-09-01'. */
export function hijriKey(h: Pick<HijriDate, 'year' | 'month' | 'day'>): string {
  return `${h.year}-${String(h.month).padStart(2, '0')}-${String(h.day).padStart(2, '0')}`;
}

export function dayNumberToIso(n: number): string {
  const d = new Date(n * DAY_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso: string, n: number): string {
  return dayNumberToIso(isoToDayNumber(iso) + n);
}

/** 0 = Ahad (Minggu) ... 6 = Sabtu. */
export function weekdayOf(iso: string): number {
  return new Date(isoToDayNumber(iso) * DAY_MS).getUTCDay();
}

export function parseHijriKey(key: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

/** Kebalikan toHijri: kunci Hijriah -> tanggal Masehi, atau null jika di luar tabel. */
export function hijriKeyToIso(key: string, months: HijriMonthEntry[]): string | null {
  const p = parseHijriKey(key);
  if (!p) return null;
  const entry = months.find((e) => e.year === p.year && e.month === p.month);
  if (!entry || p.day < 1 || p.day > entry.length) return null;
  return addDays(entry.startGregorian, p.day - 1);
}

export function formatGregorianID(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(isoToDayNumber(iso) * DAY_MS));
}

export const HIJRI_MONTH_NAMES = [
  'Muharram', 'Safar', 'Rabiul Awal', 'Rabiul Akhir', 'Jumadil Awal', 'Jumadil Akhir',
  'Rajab', 'Sya\u2019ban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah',
] as const;

export const WEEKDAY_NAMES_ID = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;

export function monthKey(e: { year: number; month: number }): string {
  return `${e.year}-${e.month}`;
}

function monthOrder(e: { year: number; month: number }): number {
  return e.year * 12 + e.month;
}

/** Gabungkan kalender bawaan dengan override (override menang), urut per bulan Hijriah. */
export function mergeCalendars(base: HijriMonthEntry[], overrides: HijriMonthEntry[]): HijriMonthEntry[] {
  const map = new Map<string, HijriMonthEntry>();
  for (const e of base) map.set(monthKey(e), e);
  for (const e of overrides) map.set(monthKey(e), e);
  return [...map.values()].sort((a, b) => monthOrder(a) - monthOrder(b));
}

function isNextMonth(prev: HijriMonthEntry, cur: HijriMonthEntry): boolean {
  return monthOrder(cur) === monthOrder(prev) + 1 || (prev.month === 12 && cur.month === 1 && cur.year === prev.year + 1);
}

/** Setelah baris ke-fromIdx diubah, rapikan awal bulan-bulan berikutnya agar menyambung. */
export function rechain(months: HijriMonthEntry[], fromIdx: number): HijriMonthEntry[] {
  const out = months.map((m) => ({ ...m }));
  for (let i = fromIdx + 1; i < out.length; i++) {
    const prev = out[i - 1];
    const cur = out[i];
    if (!prev || !cur || !isNextMonth(prev, cur)) break;
    cur.startGregorian = addDays(prev.startGregorian, prev.length);
  }
  return out;
}

export interface CalendarGap {
  prevName: string;
  nextName: string;
  /** > 0 celah (hari kosong), < 0 tumpang tindih */
  diffDays: number;
}

export function findGaps(months: HijriMonthEntry[]): CalendarGap[] {
  const gaps: CalendarGap[] = [];
  for (let i = 1; i < months.length; i++) {
    const prev = months[i - 1];
    const cur = months[i];
    if (!prev || !cur || !isNextMonth(prev, cur)) continue;
    const diff = isoToDayNumber(cur.startGregorian) - (isoToDayNumber(prev.startGregorian) + prev.length);
    if (diff !== 0) gaps.push({ prevName: `${prev.name} ${prev.year}`, nextName: `${cur.name} ${cur.year}`, diffDays: diff });
  }
  return gaps;
}

export function formatShortID(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(isoToDayNumber(iso) * DAY_MS),
  );
}
