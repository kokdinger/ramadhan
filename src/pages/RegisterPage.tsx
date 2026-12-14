import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import GoogleButton from '../components/GoogleButton';
import Spinner from '../components/Spinner';
import { fetchRegistrationOpen, useAuth } from '../hooks/useAuth';
import { REGISTRATION_FULL_MESSAGE } from '../lib/authErrors';

const MIN_PASSWORD = 8;

export default function RegisterPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState<boolean | null>(null);
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  useEffect(() => {
    void fetchRegistrationOpen().then(setOpen);
  }, []);

  function validate(): string | null {
    if (nama.trim().length < 2) return 'Nama minimal 2 karakter.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Format email tidak valid.';
    if (password.length < MIN_PASSWORD) return `Kata sandi minimal ${MIN_PASSWORD} karakter.`;
    if (password !== konfirmasi) return 'Konfirmasi kata sandi tidak sama.';
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSubmitting(true);
    const result = await signUp({ nama: nama.trim(), email: email.trim(), password });
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      if (result.error === REGISTRATION_FULL_MESSAGE) setOpen(false);
      return;
    }
    if (result.needsConfirmation) {
      setConfirmationSent(true);
      return;
    }
    navigate('/dashboard', { replace: true });
  }

  async function handleGoogle() {
    setError(null);
    const result = await signInWithGoogle();
    if (result.error) setError(result.error);
  }

  if (open === null) return <Spinner />;

  if (open === false) {
    return (
      <AuthLayout title="Pendaftaran ditutup">
        <p className="mb-4 text-sm">{REGISTRATION_FULL_MESSAGE}</p>
        <p className="text-sm">
          Sudah punya akun?{' '}
          <Link to="/login" className="font-semibold text-zamrud-700 underline dark:text-emas-400">
            Masuk
          </Link>
        </p>
      </AuthLayout>
    );
  }

  if (confirmationSent) {
    return (
      <AuthLayout title="Cek email Anda">
        <p className="mb-4 text-sm">
          Kami mengirim tautan konfirmasi ke <strong>{email}</strong>. Klik tautan tersebut untuk
          mengaktifkan akun, lalu masuk.
        </p>
        <Link to="/login" className="font-semibold text-zamrud-700 underline dark:text-emas-400">
          Ke halaman masuk
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Daftar">
      <form onSubmit={(e) => void handleSubmit(e)} noValidate>
        <FormField
          id="nama"
          label="Nama"
          autoComplete="name"
          required
          value={nama}
          onChange={(e) => setNama(e.target.value)}
        />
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
          autoComplete="new-password"
          required
          hint={`Minimal ${MIN_PASSWORD} karakter.`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <FormField
          id="konfirmasi"
          label="Ulangi kata sandi"
          type="password"
          autoComplete="new-password"
          required
          value={konfirmasi}
          onChange={(e) => setKonfirmasi(e.target.value)}
        />

        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60"
        >
          {submitting ? 'Memproses…' : 'Daftar'}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs opacity-60">
        <span className="h-px flex-1 bg-current opacity-30" />
        atau
        <span className="h-px flex-1 bg-current opacity-30" />
      </div>

      <GoogleButton label="Daftar dengan Google" onClick={() => void handleGoogle()} disabled={submitting} />

      <p className="mt-5 text-center text-sm">
        Sudah punya akun?{' '}
        <Link to="/login" className="font-semibold text-zamrud-700 underline dark:text-emas-400">
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
}
