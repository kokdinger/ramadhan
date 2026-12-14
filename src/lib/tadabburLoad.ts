import type { TadabburDay } from './content';
import { mergeTadabbur, normalizeDays } from './tadabburContent';
import { supabase } from './supabase';

export interface TadabburLoad {
  /** Isi yang dilihat pengguna (JSON bawaan + timpaan admin). */
  days: TadabburDay[];
  /** Hanya dari berkas JSON bawaan. */
  base: TadabburDay[];
  /** Hari yang ditimpa admin lewat database. */
  overridden: Set<number>;
  /** true jika tabel tadabbur_content tidak terbaca (migrasi 0005 belum dijalankan). */
  dbUnavailable: boolean;
}

export async function fetchTadabburDetailed(fresh = false): Promise<TadabburLoad> {
  const res = await fetch('/content/tadabbur-30.json', fresh ? { cache: 'no-store' } : undefined);
  if (!res.ok) throw new Error('Gagal memuat tadabbur-30.json');
  const base = normalizeDays(await res.json());

  const { data, error } = await supabase.from('tadabbur_content').select('day_number,data');
  if (error || !data) return { days: base, base, overridden: new Set(), dbUnavailable: true };

  return {
    days: mergeTadabbur(base, data),
    base,
    overridden: new Set(data.map((r) => r.day_number)),
    dbUnavailable: false,
  };
}

let cache: TadabburDay[] | null = null;

export async function loadTadabbur(): Promise<TadabburDay[]> {
  if (cache) return cache;
  const { days } = await fetchTadabburDetailed();
  cache = days;
  return days;
}

export function clearTadabburCache(): void {
  cache = null;
}
