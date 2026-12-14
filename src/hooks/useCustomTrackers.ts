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
      if (error) return 'Gagal menambah tracker. Pastikan premium Anda masih aktif.';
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
