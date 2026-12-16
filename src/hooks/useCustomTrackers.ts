import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

export interface CustomTracker {
  id: number;
  label: string;
}

export const MAX_CUSTOM_TRACKERS = 20;

/** Id tugas di daily_progress untuk tracker kustom. */
export const customTaskId = (id: number): string => `c_${id}`;

/**
 * Terjemahkan error PostgREST saat INSERT tracker. RLS menolak dengan 42501 dan
 * pesan generiknya mudah disalahartikan sebagai "premium belum aktif", jadi status
 * premium di server ikut dicek agar pesannya menunjuk penyebab sebenarnya.
 */
async function trackerErrorMessage(err: { code?: string | null; message: string }): Promise<string> {
  if (err.code === 'PGRST205') {
    return 'Tabel tracker belum ada di database. Jalankan 0005_premium_audio_konten.sql lalu 0008_fix_premium_tracker.sql.';
  }
  if (err.code === '42P17' || /infinite recursion/i.test(err.message)) {
    return 'Policy database rekursif (kode 42P17). Jalankan supabase/migrations/0009_fix_tracker_recursion.sql lalu muat ulang halaman.';
  }
  if (/row-level security/i.test(err.message)) {
    const { data: premiumOnServer } = await supabase.rpc('is_premium');
    return premiumOnServer === true
      ? 'Server menganggap premium aktif, tetapi policy/izin tabel menolak. Pastikan migrasi 0008 dan 0009 sudah dijalankan.'
      : 'Server menganggap premium belum aktif. Pastikan masa aktif belum berakhir (akun admin juga dihitung premium setelah migrasi 0008).';
  }
  if (/permission denied for sequence/i.test(err.message)) {
    return 'Izin tabel tracker belum lengkap. Jalankan supabase/migrations/0008_fix_premium_tracker.sql.';
  }
  if (err.code === '42501') {
    return 'Izin tabel tracker belum lengkap. Jalankan supabase/migrations/0008_fix_premium_tracker.sql.';
  }
  return `Gagal menambah tracker. Coba lagi. (kode ${err.code ?? 'tidak diketahui'})`;
}

export function useCustomTrackers() {
  const { user } = useAuth();
  const [trackers, setTrackers] = useState<CustomTracker[]>([]);
  const [loading, setLoading] = useState(true);
  const ref = useRef(trackers);
  ref.current = trackers;

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    void supabase
      .from('custom_trackers')
      .select('id,label')
      .order('id')
      .then(({ data }) => {
        if (!active) return;
        setTrackers(data ?? []);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  /** Mengembalikan pesan error atau null. */
  const add = useCallback(
    async (label: string): Promise<string | null> => {
      if (!user) return 'Belum masuk.';
      const clean = label.trim();
      if (clean.length < 1 || clean.length > 60) return 'Nama tracker 1 sampai 60 karakter.';
      if (ref.current.length >= MAX_CUSTOM_TRACKERS) return `Maksimal ${MAX_CUSTOM_TRACKERS} tracker.`;
      const { data, error } = await supabase
        .from('custom_trackers')
        .insert({ user_id: user.id, label: clean })
        .select('id,label')
        .single();
      if (error) return await trackerErrorMessage(error);
      setTrackers((prev) => [...prev, data]);
      return null;
    },
    [user],
  );

  const remove = useCallback(
    async (id: number): Promise<string | null> => {
      const prev = ref.current.find((t) => t.id === id);
      if (!prev) return null;
      setTrackers((list) => list.filter((t) => t.id !== id));
      const { error } = await supabase.from('custom_trackers').delete().eq('id', id);
      if (error) {
        setTrackers((list) => [...list, prev].sort((a, b) => a.id - b.id));
        return 'Gagal menghapus tracker.';
      }
      return null;
    },
    [],
  );

  return { trackers, loading, add, remove };
}
