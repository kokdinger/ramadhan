import { useEffect, useMemo, useState } from 'react';
import { loadCities } from '../lib/cities';
import type { City } from '../lib/prayer';

interface Props {
  current: City | null;
  detecting: boolean;
  error: string | null;
  onPick: (c: City) => void;
  onDetect: () => void;
}

export default function CityPicker({ current, detecting, error, onPick, onDetect }: Props) {
  const [cities, setCities] = useState<City[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    loadCities()
      .then((c) => active && setCities(c))
      .catch(() => active && setLoadError(true));
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? cities.filter((c) => c.name.toLowerCase().includes(q) || c.province.toLowerCase().includes(q)) : cities;
    return list.slice(0, 40);
  }, [cities, query]);

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={onDetect}
        disabled={detecting}
        className="min-h-[44px] w-full rounded-lg border border-zinc-300 px-4 text-sm font-semibold disabled:opacity-60 dark:border-zamrud-700"
      >
        {detecting ? 'Mencari lokasi…' : 'Gunakan lokasi saya'}
      </button>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{error}</p>}

      <label htmlFor="cari-kota" className="text-sm font-medium">Atau pilih kota</label>
      <input
        id="cari-kota"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari kota atau provinsi"
        className="min-h-[44px] w-full rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 dark:border-zamrud-700 dark:bg-zamrud-950 dark:text-zinc-100"
      />
      {loadError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">Daftar kota gagal dimuat.</p>}
      <ul className="max-h-64 divide-y divide-zinc-100 overflow-y-auto rounded-lg ring-1 ring-zinc-200 dark:divide-zamrud-800 dark:ring-zamrud-800">
        {filtered.map((c) => (
          <li key={c.name}>
            <button
              type="button"
              onClick={() => onPick(c)}
              aria-pressed={current?.name === c.name}
              className={`flex min-h-[44px] w-full items-center justify-between px-3 text-left text-sm ${current?.name === c.name ? 'bg-zamrud-50 font-semibold dark:bg-zamrud-900' : ''}`}
            >
              <span>{c.name}</span>
              <span className="text-xs opacity-60">{c.province}</span>
            </button>
          </li>
        ))}
        {filtered.length === 0 && !loadError && <li className="p-3 text-sm opacity-60">Kota tidak ditemukan.</li>}
      </ul>
    </div>
  );
}
