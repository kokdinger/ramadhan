import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  REGISTRATION_FULL_MESSAGE,
  isDatabaseSignupError,
  translateAuthError,
} from '../lib/authErrors';

export interface SignUpInput {
  nama: string;
  email: string;
  password: string;
}

export interface SignUpResult {
  error: string | null;
  /** true jika akun dibuat tetapi perlu konfirmasi email dulu. */
  needsConfirmation: boolean;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** true = pendaftaran masih dibuka. Gagal cek => anggap terbuka (trigger DB tetap menjaga). */
export async function fetchRegistrationOpen(): Promise<boolean> {
  const { data, error } = await supabase.rpc('registration_open');
  if (error) return true;
  return data !== false;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signUp = useCallback(async ({ nama, email, password }: SignUpInput): Promise<SignUpResult> => {
    if (!(await fetchRegistrationOpen())) {
      return { error: REGISTRATION_FULL_MESSAGE, needsConfirmation: false };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nama },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      if (isDatabaseSignupError(error.message)) {
        // Trigger menolak: pastikan apakah karena kuota penuh.
        const open = await fetchRegistrationOpen();
        return {
          error: open ? 'Pendaftaran gagal. Silakan coba lagi.' : REGISTRATION_FULL_MESSAGE,
          needsConfirmation: false,
        };
      }
      return { error: translateAuthError(error.message, error.code), needsConfirmation: false };
    }

    // Email sudah terdaftar + konfirmasi email aktif: Supabase mengembalikan user tanpa identities.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      return { error: 'Email ini sudah terdaftar. Silakan masuk.', needsConfirmation: false };
    }

    return { error: null, needsConfirmation: data.session === null };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? translateAuthError(error.message, error.code) : null };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    return { error: error ? translateAuthError(error.message, error.code) : null };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      signUp,
      signIn,
      signInWithGoogle,
      signOut,
    }),
    [session, loading, signUp, signIn, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}
