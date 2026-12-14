import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { premiumActive } from '../lib/premium';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

interface SubscriptionValue {
  loading: boolean;
  premiumUntil: string | null;
  /** Langganan berbayar masih aktif. */
  isPremium: boolean;
  isAdmin: boolean;
  /** Boleh memakai fitur premium: premium aktif ATAU admin. */
  hasAccess: boolean;
  refresh: () => void;
}

const Ctx = createContext<SubscriptionValue | null>(null);

/** Memuat status premium dan admin sekali, lalu dibagikan ke seluruh aplikasi. */
export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [premiumUntil, setPremiumUntil] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) {
      loadedFor.current = null;
      setPremiumUntil(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    let active = true;
    // Layar pemuatan hanya saat berganti akun, bukan saat refresh token atau muat ulang.
    if (loadedFor.current !== userId) setLoading(true);

    void Promise.all([
      supabase.from('subscriptions').select('premium_until').eq('user_id', userId).maybeSingle(),
      supabase.rpc('is_admin'),
    ]).then(([sub, admin]) => {
      if (!active) return;
      loadedFor.current = userId;
      setPremiumUntil(sub.data?.premium_until ?? null);
      setIsAdmin(!admin.error && admin.data === true);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [userId, reloadKey]);

  const value = useMemo<SubscriptionValue>(() => {
    const isPremium = premiumActive(premiumUntil);
    return {
      loading,
      premiumUntil,
      isPremium,
      isAdmin,
      hasAccess: isPremium || isAdmin,
      refresh: () => setReloadKey((k) => k + 1),
    };
  }, [loading, premiumUntil, isAdmin]);

  return createElement(Ctx.Provider, { value }, children);
}

export function useSubscription(): SubscriptionValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSubscription harus dipakai di dalam <SubscriptionProvider>');
  return v;
}
