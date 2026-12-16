import type { City } from './prayer';

let cache: City[] | null = null;

export async function loadCities(): Promise<City[]> {
  if (cache) return cache;
  const res = await fetch('/content/kota.json');
  if (!res.ok) throw new Error('Gagal memuat daftar kota');
  cache = (await res.json()) as City[];
  return cache;
}

const KEY = 'ramadan-kota';

function isCity(v: unknown): v is City {
  if (v === null || typeof v !== 'object') return false;
  const c = v as Record<string, unknown>;
  return (
    typeof c.name === 'string' &&
    typeof c.lat === 'number' &&
    typeof c.lon === 'number' &&
    typeof c.tz === 'string' &&
    Number.isFinite(c.lat) &&
    Number.isFinite(c.lon)
  );
}

export function readSavedCity(): City | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    return isCity(v) ? { ...v, province: typeof (v as City).province === 'string' ? (v as City).province : '' } : null;
  } catch {
    return null;
  }
}

export function saveCity(city: City): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(city));
  } catch {
    /* abaikan */
  }
}

/** Zona waktu perangkat jika salah satu zona Indonesia; selain itu WIB. */
export function indonesianZoneFromDevice(): string {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return tz === 'Asia/Makassar' || tz === 'Asia/Jayapura' || tz === 'Asia/Jakarta' ? tz : 'Asia/Jakarta';
}

/** Kota terdekat dari daftar (jarak haversine). */
export function nearestCity(cities: City[], lat: number, lon: number): City | null {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  let best: City | null = null;
  let bestD = Infinity;
  for (const c of cities) {
    const dLat = rad(c.lat - lat);
    const dLon = rad(c.lon - lon);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(c.lat)) * Math.sin(dLon / 2) ** 2;
    const d = 2 * R * Math.asin(Math.sqrt(a));
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}
