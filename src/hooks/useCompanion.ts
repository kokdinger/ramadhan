import { useMemo } from 'react';
import { addDaysIso, civilDate, phaseAt, prayerTimes, type City } from '../lib/prayer';
import { useNow } from './useNow';

/** Jadwal hari ini dan besok serta fase puasa saat ini untuk sebuah kota. */
export function useCompanion(city: City) {
  const now = useNow(1000);
  const iso = civilDate(now, city.tz);
  const today = useMemo(() => prayerTimes(iso, city.lat, city.lon), [iso, city.lat, city.lon]);
  const tomorrow = useMemo(() => prayerTimes(addDaysIso(iso, 1), city.lat, city.lon), [iso, city.lat, city.lon]);
  const info = phaseAt(now, today, tomorrow);
  return { now, iso, today, tomorrow, info };
}
