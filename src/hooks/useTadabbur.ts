import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { loadCalendar } from '../lib/calendar';
import type { TadabburDay } from '../lib/content';
import { loadTadabbur } from '../lib/tadabburLoad';
import { todayISO, toHijri } from '../lib/hijri';
import { defaultTadabburDay, parseDayParam } from '../lib/tadabbur';
import { useJournal } from './useJournal';

export function useTadabbur() {
  const journal = useJournal();
  const [params, setParams] = useSearchParams();

  const [days, setDays] = useState<TadabburDay[] | null>(null);
  // undefined = belum selesai dimuat; null = di luar cakupan kalender
  const [hijriToday, setHijriToday] = useState<{ month: number; day: number } | null | undefined>(undefined);
  const [contentError, setContentError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setContentError(null);
    Promise.all([loadTadabbur(), loadCalendar().catch(() => null)])
      .then(([d, cal]) => {
        if (!active) return;
        const h = cal ? toHijri(todayISO(), cal) : null;
        setDays(d);
        setHijriToday(h ? { month: h.month, day: h.day } : null);
      })
      .catch((e: unknown) => {
        if (active) setContentError(e instanceof Error ? e.message : 'Gagal memuat konten.');
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const defaultDay = useMemo(
    () => defaultTadabburDay(hijriToday ?? null, new Set(journal.entries.map((e) => e.day_number))),
    [hijriToday, journal.entries],
  );

  const selectedDay = parseDayParam(params.get('hari')) ?? defaultDay;

  const setDay = useCallback(
    (n: number) => setParams({ hari: String(n) }, { replace: true }),
    [setParams],
  );

  const loading = journal.loading || (days === null && contentError === null) || hijriToday === undefined;

  return {
    loading,
    error: contentError ?? journal.error,
    reload: () => {
      setReloadKey((k) => k + 1);
      journal.reload();
    },
    days,
    journal,
    selectedDay,
    defaultDay,
    setDay,
  };
}
