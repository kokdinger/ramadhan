import { useState, type FormEvent } from 'react';
import { translateAuthError } from '../lib/authErrors';
import { supabase } from '../lib/supabase';
import FormField from './FormField';

const MIN_PASSWORD = 8;

interface Props {
  submitLabel?: string;
  onSuccess?: () => void;
}

export default function PasswordForm({ submitLabel = 'Simpan kata sandi', onSuccess }: Props) {
  const [password, setPassword] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setDone(false);
    if (password.length < MIN_PASSWORD) {
      setError(`Kata sandi minimal ${MIN_PASSWORD} karakter.`);
      return;
    }
    if (password !== konfirmasi) {
      setError('Konfirmasi kata sandi tidak sama.');
      return;
    }
    setError(null);
    setSaving(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (err) {
      setError(translateAuthError(err.message, err.code));
      return;
    }
    setPassword('');
    setKonfirmasi('');
    setDone(true);
    onSuccess?.();
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <FormField id="pw-baru" label="Kata sandi baru" type="password" autoComplete="new-password" hint={`Minimal ${MIN_PASSWORD} karakter.`} value={password} onChange={(e) => setPassword(e.target.value)} />
      <FormField id="pw-konfirmasi" label="Ulangi kata sandi baru" type="password" autoComplete="new-password" value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} />
      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>
      )}
      {done && (
        <p role="status" className="mb-3 rounded-lg bg-zamrud-50 p-3 text-sm text-zamrud-800 dark:bg-zamrud-950 dark:text-zamrud-100">Kata sandi tersimpan.</p>
      )}
      <button type="submit" disabled={saving || !password} className="min-h-[44px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60">
        {saving ? 'Menyimpan…' : submitLabel}
      </button>
    </form>
  );
}
