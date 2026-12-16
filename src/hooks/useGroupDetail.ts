import { useCallback, useEffect, useState } from 'react';
import { todayISO } from '../lib/hijri';
import { GROUPS_NOT_READY, groupMessage, isRpcMissing } from '../lib/groups';
import { supabase } from '../lib/supabase';
import type { GroupActionResult, GroupMemberProgress, MyGroupRow } from '../types/database';
import { useAuth } from './useAuth';

export function useGroupDetail(groupId: string | undefined) {
  const { user } = useAuth();
  const [group, setGroup] = useState<MyGroupRow | null>(null);
  const [members, setMembers] = useState<GroupMemberProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [today] = useState(() => todayISO());

  useEffect(() => {
    if (!user || !groupId) return;
    let active = true;
    void Promise.all([
      supabase.rpc('my_groups'),
      supabase.rpc('group_progress', { p_group: groupId, p_today: today }),
    ]).then(([g, p]) => {
      if (!active) return;
      const mine = g.data?.find((x) => x.id === groupId) ?? null;
      if (g.error || p.error || !mine) {
        const notReady = isRpcMissing(g.error) || isRpcMissing(p.error);
        setError(notReady ? GROUPS_NOT_READY : 'Grup tidak ditemukan, atau Anda bukan anggotanya.');
        setLoading(false);
        return;
      }
      setGroup(mine);
      setMembers(p.data);
      setError(null);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user, groupId, today, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  /** Jalankan aksi RPC; pesan error atau null. */
  const run = useCallback(
    async (call: () => PromiseLike<{ data: GroupActionResult | null; error: { message: string } | null }>, reloadAfter: boolean) => {
      const { data, error: err } = await call();
      if (err || !data) return 'Gagal memproses. Coba lagi.';
      if (data.status !== 'ok') return groupMessage(data.status);
      if (reloadAfter) setReloadKey((k) => k + 1);
      return null;
    },
    [],
  );

  const setSharing = useCallback(
    (share: boolean) => run(() => supabase.rpc('set_group_sharing', { p_group: groupId ?? '', p_share: share }), true),
    [groupId, run],
  );
  const leave = useCallback(() => run(() => supabase.rpc('leave_group', { p_group: groupId ?? '' }), false), [groupId, run]);
  const remove = useCallback(() => run(() => supabase.rpc('delete_group', { p_group: groupId ?? '' }), false), [groupId, run]);
  const kick = useCallback(
    (userId: string) => run(() => supabase.rpc('remove_group_member', { p_group: groupId ?? '', p_user: userId }), true),
    [groupId, run],
  );
  const regenerate = useCallback(
    () => run(() => supabase.rpc('regenerate_invite', { p_group: groupId ?? '' }), true),
    [groupId, run],
  );

  return { group, members, today, loading, error, reload, setSharing, leave, remove, kick, regenerate };
}
