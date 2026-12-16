import { useCallback, useState } from 'react';
import { indonesianZoneFromDevice, loadCities, nearestCity, readSavedCity, saveCity } from '../lib/cities';
import type { City } from '../lib/prayer';

export function useCity() {
  const [city, setCityState] = useState<City | null>(readSavedCity);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setCity = useCallback((c: City) => {
    saveCity(c);
    setCityState(c);
    setError(null);
  }, []);

  /** Pakai lokasi perangkat (izin diminta browser); koordinat tidak dikirim ke server. */
  const detect = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setError('Perangkat ini tidak mendukung deteksi lokasi.');
      return;
    }
    setDetecting(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void (async () => {
          const { latitude, longitude } = pos.coords;
          let name = 'Lokasi saya';
          try {
            const near = nearestCity(await loadCities(), latitude, longitude);
            if (near) name = `Dekat ${near.name}`;
          } catch {
            /* tetap pakai nama bawaan */
          }
          setCity({ name, province: '', lat: latitude, lon: longitude, tz: indonesianZoneFromDevice() });
          setDetecting(false);
        })();
      },
      () => {
        setDetecting(false);
        setError('Lokasi tidak bisa diambil. Pilih kota dari daftar.');
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 3_600_000 },
    );
  }, [setCity]);

  return { city, setCity, detect, detecting, error };
}
