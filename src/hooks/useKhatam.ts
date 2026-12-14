import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadCalendar } from '../lib/calendar';
import { addDays, todayISO } from '../lib/hijri';
import {
  TOTAL_PAGES,
  cumulativeSeries,
  juzOfPage,
  planFor,
  positionAsOf,
  type Plan,
} from '../lib/khatam';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

export interface KhatamEntry {
  id: number;
  log_date: string;
  juz: number;
  halaman: number;
  ayat: number | null;
}

export interface KhatamSettings {
  targetDays: number;
  mulai: string | null;
}

export interface AddLogInput {
  date: string;
  halaman: number;
  ayat: number | null;
}

export function useKhatam() {
  const { user } = useAuth();

  const [settings, setSettings] = useState<KhatamSettings | null>(null);
  const [logs, setLogs] = useState<KhatamEntry[]>([]);
  const [defaultStart, setDefaultStart] = useState(() => todayISO());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [today, setToday] = useState(() => todayISO());

  const logsRef = useRef(logs);
  logsRef.current = logs;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') setToday(todayISO());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setLoadError(null);

    Promise.all([
      supabase.from('profiles').select('target_khatam_hari,khatam_mulai').eq('id', user.id).single(),
      supabase.from('khatam_log').select('id,log_date,juz,halaman,ayat').order('log_date').order('id').limit(1000),
      loadCalendar(),
    ])
      .then(([p, l, cal]) => {
        if (!active) return;
        if (p.error) throw new Error(p.error.message);
        if (l.error) throw new Error(l.error.message);
        const now = todayISO();
        const ramadan = cal.find((m) => m.month === 9 && addDays(m.startGregorian, m.length - 1) >= now);
        setDefaultStart(ramadan?.startGregorian ?? now);
        setSettings({ targetDays: p.data.target_khatam_hari, mulai: p.data.khatam_mulai });
        setLogs(l.data);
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
  }, [user, reloadKey]);

  const mulai = settings?.mulai ?? null;
  const targetDays = settings?.targetDays ?? 30;

  const activeLogs = useMemo(() => (mulai ? logs.filter((l) => l.log_date >= mulai) : []), [logs, mulai]);
  const posNow = useMemo(() => positionAsOf(activeLogs, today), [activeLogs, today]);
  const posBeforeToday = useMemo(() => positionAsOf(activeLogs, addDays(today, -1)), [activeLogs, today]);

  const plan: Plan | null = useMemo(
    () => (mulai ? planFor({ targetDays, startIso: mulai, todayIso: today, posBeforeToday, posNow }) : null),
    [mulai, targetDays, today, posBeforeToday, posNow],
  );

  const series = useMemo(() => {
    if (!mulai || !plan) return [0];
    const last = Math.min(400, Math.max(0, plan.dayIndex));
    return cumulativeSeries(activeLogs, mulai, last);
  }, [mulai, plan, activeLogs]);

  /** Mengembalikan pesan error (Bahasa Indonesia) atau null jika berhasil. */
  const addLog = useCallback(
    async ({ date, halaman, ayat }: AddLogInput): Promise<string | null> => {
      const cur = settingsRef.current;
      if (!user || !cur?.mulai) return 'Pengaturan khatam belum siap.';
      if (!Number.isInteger(halaman) || halaman < 1 || halaman > TOTAL_PAGES) {
        return `Halaman harus antara 1 dan ${TOTAL_PAGES}.`;
      }
      if (ayat !== null && (!Number.isInteger(ayat) || ayat < 1)) return 'Nomor ayat tidak valid.';
      if (date < cur.mulai) return 'Tanggal tidak boleh sebelum tanggal mulai khatam.';
      if (date > todayISO()) return 'Tanggal tidak boleh di masa depan.';

      const active = logsRef.current.filter((l) => l.log_date >= (cur.mulai ?? ''));
      const pos = positionAsOf(active, date);
      if (halaman <= pos) {
        return `Halaman harus lebih besar dari posisi terakhir (${pos}). Untuk koreksi, hapus catatan di riwayat.`;
      }

      const tempId = -Date.now();
      const optimistic: KhatamEntry = { id: tempId, log_date: date, juz: juzOfPage(halaman), halaman, ayat };
      setActionError(null);
      setLogs((prev) => [...prev, optimistic]);

      const { data, error } = await supabase
        .from('khatam_log')
        .insert({ user_id: user.id, log_date: date, juz: optimistic.juz, halaman, ayat })
        .select('id,log_date,juz,halaman,ayat')
        .single();

      if (error) {
        setLogs((prev) => prev.filter((l) => l.id !== tempId));
        return 'Gagal menyimpan catatan. Coba lagi.';
      }
      setLogs((prev) => prev.map((l) => (l.id === tempId ? data : l)));
      return null;
    },
    [user],
  );

  const removeLog = useCallback(async (id: number) => {
    const removed = logsRef.current.find((l) => l.id === id);
    if (!removed) return;
    setActionError(null);
    setLogs((prev) => prev.filter((l) => l.id !== id));
    const { error } = await supabase.from('khatam_log').delete().eq('id', id);
    if (error) {
      setLogs((prev) => [...prev, removed].sort((a, b) => a.log_date.localeCompare(b.log_date) || a.id - b.id));
      setActionError('Gagal menghapus catatan.');
    }
  }, []);

  /** Simpan target hari + tanggal mulai. Mengembalikan pesan error atau null. */
  const saveSettings = useCallback(
    async (next: { targetDays: number; mulai: string }): Promise<string | null> => {
      if (!user) return 'Belum masuk.';
      if (!Number.isInteger(next.targetDays) || next.targetDays < 1 || next.targetDays > 365) {
        return 'Target hari harus antara 1 dan 365.';
      }
      const prev = settingsRef.current;
      setSettings(next);
      const { error } = await supabase
        .from('profiles')
        .update({ target_khatam_hari: next.targetDays, khatam_mulai: next.mulai })
        .eq('id', user.id);
      if (error) {
        setSettings(prev);
        return 'Gagal menyimpan pengaturan. Coba lagi.';
      }
      return null;
    },
    [user],
  );

  return {
    loading,
    loadError,
    reload: () => setReloadKey((k) => k + 1),
    actionError,
    today,
    settings,
    mulai,
    targetDays,
    defaultStart,
    activeLogs,
    posNow,
    plan,
    series,
    addLog,
    removeLog,
    saveSettings,
  };
}
