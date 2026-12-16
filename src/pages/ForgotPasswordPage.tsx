import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import { translateAuthError } from '../lib/authErrors';
import { supabase } from '../lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Format email tidak valid.');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/atur-sandi`,
    });
    setBusy(false);
    if (err) setError(translateAuthError(err.message, err.code));
    else setSent(true);
  }

  return (
    <AuthLayout title="Lupa kata sandi">
      {sent ? (
        <p className="text-sm">
          Jika email <strong>{email}</strong> terdaftar, tautan untuk mengatur ulang kata sandi sudah dikirim. Cek kotak masuk dan folder spam.
        </p>
      ) : (
        <form onSubmit={(e) => void submit(e)} noValidate>
          <FormField id="lupa-email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}
          <button type="submit" disabled={busy || !email} className="min-h-[44px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60">
            {busy ? 'Mengirim…' : 'Kirim tautan'}
          </button>
        </form>
      )}
      <p className="mt-5 text-center text-sm">
        <Link to="/login" className="font-semibold text-zamrud-700 underline dark:text-emas-400">Kembali ke halaman masuk</Link>
      </p>
    </AuthLayout>
  );
}
