import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import GoogleButton from '../components/GoogleButton';
import { fetchRegistrationOpen, useAuth } from '../hooks/useAuth';
import {
  REGISTRATION_FULL_MESSAGE,
  consumeOAuthError,
  isDatabaseSignupError,
  translateAuthError,
} from '../lib/authErrors';

export default function LoginPage() {
  const { signIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Error dari redirect Google (mis. kuota penuh saat akun baru dibuat).
  useEffect(() => {
    const raw = consumeOAuthError();
    if (!raw) return;
    if (isDatabaseSignupError(raw)) {
      void fetchRegistrationOpen().then((open) =>
        setError(open ? 'Pendaftaran dengan Google gagal. Silakan coba lagi.' : REGISTRATION_FULL_MESSAGE),
      );
    } else {
      setError(translateAuthError(raw));
    }
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await signIn(email.trim(), password);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    navigate(from, { replace: true });
  }

  async function handleGoogle() {
    setError(null);
    const result = await signInWithGoogle();
    if (result.error) setError(result.error);
  }

  return (
    <AuthLayout title="Masuk">
      <form onSubmit={(e) => void handleSubmit(e)} noValidate>
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <FormField
          id="password"
          label="Kata sandi"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <p className="-mt-2 mb-4 text-right text-sm">
          <Link to="/lupa-sandi" className="font-medium text-zamrud-700 underline dark:text-emas-400">
            Lupa kata sandi?
          </Link>
        </p>

        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || !email || !password}
          className="min-h-[44px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60"
        >
          {submitting ? 'Memproses…' : 'Masuk'}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs opacity-60">
        <span className="h-px flex-1 bg-current opacity-30" />
        atau
        <span className="h-px flex-1 bg-current opacity-30" />
      </div>

      <GoogleButton label="Masuk dengan Google" onClick={() => void handleGoogle()} disabled={submitting} />

      <p className="mt-5 text-center text-sm">
        Belum punya akun?{' '}
        <Link to="/register" className="font-semibold text-zamrud-700 underline dark:text-emas-400">
          Daftar
        </Link>
      </p>
    </AuthLayout>
  );
}
