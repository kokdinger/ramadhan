import type { Phase } from './prayer';

export interface Doa {
  id: string;
  judul: string;
  kategori: 'sahur' | 'puasa' | 'berbuka' | 'malam' | 'harian';
  arab: string;
  latin: string;
  terjemah: string;
  sumber: string;
  catatan?: string;
  /** Ikut dalam rotasi "doa pilihan hari ini". */
  rotasi?: boolean;
}

let cache: Doa[] | null = null;

export async function loadDoa(): Promise<Doa[]> {
  if (cache) return cache;
  const res = await fetch('/content/doa.json');
  if (!res.ok) throw new Error('Gagal memuat doa.json');
  cache = (await res.json()) as Doa[];
  return cache;
}

const PHASE_CATEGORIES: Record<Phase, Doa['kategori'][]> = {
  sahur: ['sahur'],
  imsak: ['sahur'],
  puasa: ['puasa', 'berbuka'],
  malam: ['berbuka', 'malam'],
};

/** Doa yang cocok dengan fase sekarang. Doa Lailatul Qadr hanya muncul pada sepuluh malam terakhir. */
export function doaForPhase(all: Doa[], phase: Phase, ramadanDay: number | null): Doa[] {
  const cats = PHASE_CATEGORIES[phase];
  return all.filter((d) => {
    if (d.id === 'doa-lailatul-qadr') return phase === 'malam' && ramadanDay !== null && ramadanDay >= 20;
    if (d.id === 'dzikir-witir') return phase === 'malam';
    return cats.includes(d.kategori) && !d.rotasi;
  });
}

/** Doa pilihan yang berganti tiap hari. dayKey: angka yang naik tiap hari. */
export function doaOfTheDay(all: Doa[], dayKey: number): Doa | null {
  const pool = all.filter((d) => d.rotasi && d.id !== 'doa-lailatul-qadr' && d.id !== 'dzikir-witir');
  if (pool.length === 0) return null;
  const i = ((Math.floor(dayKey) % pool.length) + pool.length) % pool.length;
  return pool[i] ?? null;
}
