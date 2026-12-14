import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MAX_REFLECTION_LENGTH } from '../lib/tadabbur';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

export interface JournalEntry {
  id: number;
  day_number: number;
  reflection: string;
  created_at: string;
}

const COLUMNS = 'id,day_number,reflection,created_at';

export function useJournal() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError(null);
    void supabase
      .from('tadabbur_journal')
      .select(COLUMNS)
      .order('day_number')
      .then(({ data, error: err }) => {
        if (!active) return;
        if (err) setError(err.message);
        else setEntries(data);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, reloadKey]);

  const byDay = useMemo(() => new Map(entries.map((e) => [e.day_number, e])), [entries]);

  /** Simpan (buat atau perbarui) refleksi satu hari. Mengembalikan pesan error atau null. */
  const save = useCallback(
    async (day: number, text: string): Promise<string | null> => {
      if (!user) return 'Belum masuk.';
      const reflection = text.trim();
      if (reflection.length === 0) return 'Refleksi tidak boleh kosong.';
      if (reflection.length > MAX_REFLECTION_LENGTH) return `Refleksi maksimal ${MAX_REFLECTION_LENGTH} karakter.`;

      const prev = entriesRef.current.find((e) => e.day_number === day);
      const optimistic: JournalEntry = {
        id: prev?.id ?? -Date.now(),
        day_number: day,
        reflection,
        created_at: prev?.created_at ?? new Date().toISOString(),
      };
      const place = (entry: JournalEntry) =>
        setEntries((list) => [...list.filter((e) => e.day_number !== day), entry].sort((a, b) => a.day_number - b.day_number));
      place(optimistic);

      const { data, error: err } = await supabase
        .from('tadabbur_journal')
        .upsert({ user_id: user.id, day_number: day, reflection }, { onConflict: 'user_id,day_number' })
        .select(COLUMNS)
        .single();

      if (err) {
        if (prev) place(prev);
        else setEntries((list) => list.filter((e) => e.day_number !== day));
        return 'Gagal menyimpan refleksi. Coba lagi.';
      }
      place(data);
      return null;
    },
    [user],
  );

  const remove = useCallback(
    async (day: number): Promise<string | null> => {
      if (!user) return 'Belum masuk.';
      const prev = entriesRef.current.find((e) => e.day_number === day);
      if (!prev) return null;
      setEntries((list) => list.filter((e) => e.day_number !== day));
      const { error: err } = await supabase.from('tadabbur_journal').delete().eq('user_id', user.id).eq('day_number', day);
      if (err) {
        setEntries((list) => [...list, prev].sort((a, b) => a.day_number - b.day_number));
        return 'Gagal menghapus refleksi.';
      }
      return null;
    },
    [user],
  );

  return { entries, byDay, loading, error, reload: () => setReloadKey((k) => k + 1), save, remove };
}
