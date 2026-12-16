import { useCallback, useEffect, useState } from 'react';
import { GROUPS_NOT_READY, groupMessage, isRpcMissing } from '../lib/groups';
import { supabase } from '../lib/supabase';
import type { MyGroupRow } from '../types/database';
import { useAuth } from './useAuth';

export interface ActionOutcome {
  /** Pesan error (Bahasa Indonesia) atau null jika berhasil. */
  message: string | null;
  id?: string;
}

export function useGroups() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<MyGroupRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase.rpc('my_groups').then(({ data, error: err }) => {
      if (!active) return;
      if (err) setError(isRpcMissing(err) ? GROUPS_NOT_READY : err.message);
      else {
        setGroups(data);
        setError(null);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const create = useCallback(async (name: string): Promise<ActionOutcome> => {
    const { data, error: err } = await supabase.rpc('create_group', { p_name: name });
    if (err) return { message: isRpcMissing(err) ? GROUPS_NOT_READY : 'Gagal membuat grup. Coba lagi.' };
    if (data.status !== 'ok') return { message: groupMessage(data.status) };
    setReloadKey((k) => k + 1);
    return { message: null, id: data.id };
  }, []);

  const join = useCallback(async (code: string): Promise<ActionOutcome> => {
    const { data, error: err } = await supabase.rpc('join_group', { p_code: code });
    if (err) return { message: isRpcMissing(err) ? GROUPS_NOT_READY : 'Gagal bergabung. Coba lagi.' };
    if (data.status === 'ok' || data.status === 'already_member') {
      setReloadKey((k) => k + 1);
      return { message: null, id: data.id };
    }
    return { message: groupMessage(data.status) };
  }, []);

  return { groups, loading, error, reload, create, join };
}
