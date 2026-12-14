import { loadHijriCalendar, mergeCalendars, monthKey, type HijriMonthEntry } from './hijri';
import { supabase } from './supabase';

export interface CalendarLoad {
  months: HijriMonthEntry[];
  /** Kunci 'tahun-bulan' yang berasal dari tabel hijri_months. */
  dbKeys: Set<string>;
  /** true jika tabel override tidak terbaca (mis. migrasi 0003 belum dijalankan). */
  dbUnavailable: boolean;
}

async function fetchCalendar(): Promise<CalendarLoad> {
  const base = await loadHijriCalendar();
  const { data, error } = await supabase
    .from('hijri_months')
    .select('year,month,name,start_gregorian,length,confirmed');

  if (error || !data) {
    return { months: mergeCalendars(base, []), dbKeys: new Set(), dbUnavailable: true };
  }

  const overrides: HijriMonthEntry[] = data.map((r) => ({
    year: r.year,
    month: r.month,
    name: r.name,
    startGregorian: r.start_gregorian,
    length: r.length === 30 ? 30 : 29,
    confirmed: r.confirmed,
  }));

  return {
    months: mergeCalendars(base, overrides),
    dbKeys: new Set(overrides.map(monthKey)),
    dbUnavailable: false,
  };
}

const TTL_MS = 30_000;
let cache: { at: number; promise: Promise<CalendarLoad> } | null = null;

/** force=true selalu mengambil ulang (dipakai halaman admin setelah menyimpan). */
export function loadCalendarDetailed(force = false): Promise<CalendarLoad> {
  const now = Date.now();
  if (!force && cache && now - cache.at < TTL_MS) return cache.promise;
  const promise = fetchCalendar();
  cache = { at: now, promise };
  promise.catch(() => {
    if (cache?.promise === promise) cache = null;
  });
  return promise;
}

export async function loadCalendar(): Promise<HijriMonthEntry[]> {
  return (await loadCalendarDetailed()).months;
}
