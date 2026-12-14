import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadCalendar } from '../lib/calendar';
import { supabase } from '../lib/supabase';
import {
  hijriKey,
  hijriKeyToIso,
  parseHijriKey,
  toHijri,
  todayISO,
  type HijriDate,
  type HijriMonthEntry,
} from '../lib/hijri';
import { computeStreaks, isActiveDay, type StreakResult } from '../lib/streak';
import { tasksFor, type TaskDef } from '../lib/tasks';
import { useAuth } from './useAuth';

/** hijriKey -> taskId -> true (hanya tugas yang selesai disimpan). */
type Progress = Record<string, Record<string, boolean>>;

export interface DayStat {
  done: number;
  total: number;
}

async function fetchCompletedRows(): Promise<{ hijri_date: string; task_id: string }[]> {
  const PAGE = 1000; // batas default PostgREST Supabase
  const out: { hijri_date: string; task_id: string }[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('daily_progress')
      .select('id,hijri_date,task_id')
      .eq('completed', true)
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...data);
    if (data.length < PAGE) break;
  }
  return out;
}

function countDone(tasks: TaskDef[], day: Record<string, boolean> | undefined): number {
  return tasks.reduce((n, t) => n + (day?.[t.id] ? 1 : 0), 0);
}

export function useTracker() {
  const { user } = useAuth();

  const [months, setMonths] = useState<HijriMonthEntry[] | null>(null);
  const [progress, setProgress] = useState<Progress>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [today, setToday] = useState(() => todayISO());
  const [picked, setPicked] = useState<string | null>(null);
  const selectedDate = picked ?? today;

  const progressRef = useRef(progress);
  progressRef.current = progress;

  // Perbarui "hari ini" saat tab kembali aktif (melewati tengah malam).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') setToday(todayISO());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // Muat kalender + seluruh progres pengguna sekali saat mount.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([loadCalendar(), fetchCompletedRows()])
      .then(([cal, rows]) => {
        if (!active) return;
        const next: Progress = {};
        for (const r of rows) (next[r.hijri_date] ??= {})[r.task_id] = true;
        setMonths(cal);
        setProgress(next);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setLoadError(e instanceof Error ? e.message : 'Gagal memuat data.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const hijri: HijriDate | null = useMemo(
    () => (months ? toHijri(selectedDate, months) : null),
    [months, selectedDate],
  );
  const tasks = useMemo(() => tasksFor(hijri), [hijri]);
  const doneMap = hijri ? (progress[hijriKey(hijri)] ?? {}) : {};
  const isFuture = selectedDate > today;

  const statFor = useCallback(
    (iso: string): DayStat | null => {
      const h = months ? toHijri(iso, months) : null;
      if (!h) return null;
      const list = tasksFor(h);
      return { done: countDone(list, progress[hijriKey(h)]), total: list.length };
    },
    [months, progress],
  );

  const streak: StreakResult = useMemo(() => {
    if (!months) return { current: 0, longest: 0, lastActive: null };
    const activeDates: string[] = [];
    for (const [key, day] of Object.entries(progress)) {
      const parts = parseHijriKey(key);
      const iso = hijriKeyToIso(key, months);
      if (!parts || !iso) continue;
      const list = tasksFor(parts);
      if (isActiveDay(countDone(list, day), list.length)) activeDates.push(iso);
    }
    return computeStreaks(activeDates, today);
  }, [months, progress, today]);

  // Simpan ringkasan streak ke tabel streaks (cache untuk dashboard).
  const lastSynced = useRef('');
  useEffect(() => {
    if (loading || loadError || !user) return;
    const sig = `${streak.current}|${streak.longest}|${streak.lastActive ?? ''}`;
    if (sig === lastSynced.current) return;
    const handle = setTimeout(() => {
      void supabase
        .from('streaks')
        .upsert({
          user_id: user.id,
          current_streak: streak.current,
          longest_streak: streak.longest,
          last_active_date: streak.lastActive,
        })
        .then(({ error }) => {
          if (!error) lastSynced.current = sig;
        });
    }, 700);
    return () => clearTimeout(handle);
  }, [streak, loading, loadError, user]);

  const setLocal = useCallback((key: string, taskId: string, value: boolean) => {
    setProgress((prev) => {
      const day = { ...(prev[key] ?? {}) };
      if (value) day[taskId] = true;
      else delete day[taskId];
      return { ...prev, [key]: day };
    });
  }, []);

  /** Update optimistik; dibatalkan jika penyimpanan gagal. */
  const toggle = useCallback(
    async (taskId: string) => {
      if (!user || !months || isFuture) return;
      const h = toHijri(selectedDate, months);
      if (!h) return;
      const key = hijriKey(h);
      const next = !progressRef.current[key]?.[taskId];

      setSaveError(null);
      setLocal(key, taskId, next);

      const { error } = await supabase.from('daily_progress').upsert(
        { user_id: user.id, hijri_date: key, task_id: taskId, completed: next },
        { onConflict: 'user_id,hijri_date,task_id' },
      );

      if (error) {
        // Batalkan hanya jika belum ada perubahan lain pada tugas yang sama.
        if (!!progressRef.current[key]?.[taskId] === next) setLocal(key, taskId, !next);
        setSaveError('Gagal menyimpan. Perubahan dibatalkan, coba lagi.');
      }
    },
    [user, months, isFuture, selectedDate, setLocal],
  );

  const selectDate = useCallback(
    (iso: string) => setPicked(iso === today ? null : iso),
    [today],
  );

  return {
    loading,
    loadError,
    reload: () => setReloadKey((k) => k + 1),
    saveError,
    dismissSaveError: () => setSaveError(null),
    months,
    today,
    selectedDate,
    selectDate,
    hijri,
    tasks,
    doneMap,
    isFuture,
    statFor,
    streak,
    toggle,
  };
}
