import { useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import FormField from '../components/FormField';
import PasswordForm from '../components/PasswordForm';
import PremiumCta from '../components/PremiumCta';
import { useAuth } from '../hooks/useAuth';
import { useSubscription } from '../hooks/useSubscription';
import { useTheme, type ThemeMode } from '../hooks/useTheme';
import { daysLeft, formatDateID } from '../lib/premium';
import { supabase } from '../lib/supabase';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';

const REDEEM_MESSAGES: Record<string, string> = {
  invalid: 'Kode tidak ditemukan. Periksa kembali penulisannya.',
  used: 'Kode ini sudah pernah dipakai.',
  rate_limited: 'Terlalu banyak percobaan salah. Coba lagi dalam 1 jam.',
  unauthenticated: 'Silakan masuk lagi.',
};

const THEMES: { value: ThemeMode; label: string }[] = [
  { value: 'sistem', label: 'Ikuti perangkat' },
  { value: 'terang', label: 'Terang' },
  { value: 'gelap', label: 'Gelap' },
];

export default function SettingsPage() {
  const { user } = useAuth();
  const sub = useSubscription();
  const theme = useTheme();
  const { hash } = useLocation();

  const metaNama = (user?.user_metadata?.nama as string | undefined) ?? '';
  const [nama, setNama] = useState(metaNama);
  const [namaMsg, setNamaMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [savingNama, setSavingNama] = useState(false);

  const [code, setCode] = useState('');
  const [redeemMsg, setRedeemMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [redeeming, setRedeeming] = useState(false);

  useEffect(() => {
    if (hash === '#premium') document.getElementById('premium')?.scrollIntoView({ behavior: 'smooth' });
  }, [hash, sub.loading]);

  const providers = (user?.app_metadata?.providers as string[] | undefined) ?? [];
  const viaGoogle = providers.includes('google');

  async function saveNama(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const clean = nama.trim();
    if (clean.length < 2) {
      setNamaMsg({ type: 'error', text: 'Nama minimal 2 karakter.' });
      return;
    }
    setSavingNama(true);
    setNamaMsg(null);
    const [a, b] = await Promise.all([
      supabase.from('profiles').update({ nama: clean }).eq('id', user.id),
      supabase.auth.updateUser({ data: { nama: clean } }),
    ]);
    setSavingNama(false);
    setNamaMsg(a.error || b.error ? { type: 'error', text: 'Gagal menyimpan nama.' } : { type: 'ok', text: 'Nama tersimpan.' });
  }

  async function redeem(e: FormEvent) {
    e.preventDefault();
    setRedeemMsg(null);
    setRedeeming(true);
    const { data, error } = await supabase.rpc('redeem_activation_code', { p_code: code });
    setRedeeming(false);
    if (error || !data) {
      setRedeemMsg({ type: 'error', text: 'Gagal memproses kode. Coba lagi.' });
      return;
    }
    if (data.status === 'ok' && data.premium_until) {
      setRedeemMsg({ type: 'ok', text: `Premium aktif sampai ${formatDateID(data.premium_until)}.` });
      setCode('');
      sub.refresh();
    } else {
      setRedeemMsg({ type: 'error', text: REDEEM_MESSAGES[data.status] ?? 'Kode tidak valid.' });
    }
  }

  return (
    <div className="space-y-5 px-4 pb-8 pt-2">
      <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Pengaturan</h2>

      <section className={card} aria-label="Akun">
        <h3 className="mb-1 font-semibold">Akun</h3>
        <p className="mb-3 text-sm opacity-70">
          {user?.email}
          {providers.length > 0 && ` · masuk dengan ${providers.map((p) => (p === 'google' ? 'Google' : 'Email')).join(' dan ')}`}
        </p>
        <form onSubmit={(e) => void saveNama(e)} noValidate>
          <FormField id="set-nama" label="Nama" value={nama} onChange={(e) => setNama(e.target.value)} />
          {namaMsg && <p role={namaMsg.type === 'error' ? 'alert' : 'status'} className={`mb-3 text-sm ${namaMsg.type === 'error' ? 'text-red-600 dark:text-red-300' : 'text-zamrud-700 dark:text-emas-400'}`}>{namaMsg.text}</p>}
          <button type="submit" disabled={savingNama || nama.trim() === metaNama} className="min-h-[44px] w-full rounded-lg border border-zinc-300 px-4 font-semibold disabled:opacity-50 dark:border-zamrud-700">
            {savingNama ? 'Menyimpan…' : 'Simpan nama'}
          </button>
        </form>
      </section>

      <section className={card} aria-label="Kata sandi">
        <h3 className="mb-1 font-semibold">Kata sandi</h3>
        <p className="mb-3 text-sm opacity-70">
          {viaGoogle
            ? 'Anda mendaftar dengan Google. Buat kata sandi di sini agar bisa masuk dengan email dan kata sandi, tanpa lewat Google.'
            : 'Ganti kata sandi akun Anda.'}
        </p>
        <PasswordForm submitLabel={viaGoogle ? 'Buat kata sandi' : 'Ganti kata sandi'} />
      </section>

      <section id="premium" className={card} aria-label="Premium">
        <h3 className="mb-1 font-semibold">Premium</h3>
        {sub.loading ? (
          <p className="text-sm opacity-60">Memuat…</p>
        ) : sub.isAdmin && !sub.isPremium ? (
          <p className="mb-3 text-sm"><span className="font-semibold text-zamrud-700 dark:text-emas-400">Akun admin:</span> akses penuh ke semua fitur premium.</p>
        ) : sub.isPremium && sub.premiumUntil ? (
          <p className="mb-3 text-sm">
            <span className="font-semibold text-zamrud-700 dark:text-emas-400">Aktif</span> sampai {formatDateID(sub.premiumUntil)} ({daysLeft(sub.premiumUntil)} hari lagi).
          </p>
        ) : (
          <p className="mb-3 text-sm opacity-70">{sub.premiumUntil ? 'Premium Anda sudah berakhir.' : 'Anda memakai versi gratis.'}</p>
        )}

        <form onSubmit={(e) => void redeem(e)} noValidate className="mb-4">
          <FormField id="kode-aktivasi" label="Kode aktivasi" value={code} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="XXXX-XXXX-XXXX-XXXX" onChange={(e) => setCode(e.target.value)} hint="Memasukkan kode saat premium masih aktif akan memperpanjang masa aktifnya." />
          {redeemMsg && <p role={redeemMsg.type === 'error' ? 'alert' : 'status'} className={`mb-3 text-sm ${redeemMsg.type === 'error' ? 'text-red-600 dark:text-red-300' : 'font-semibold text-zamrud-700 dark:text-emas-400'}`}>{redeemMsg.text}</p>}
          <button type="submit" disabled={redeeming || code.trim() === ''} className="min-h-[44px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60">
            {redeeming ? 'Memproses…' : 'Aktifkan kode'}
          </button>
        </form>

        <PremiumCta />
      </section>

      <section className={card} aria-label="Tampilan">
        <h3 className="mb-2 font-semibold">Tampilan</h3>
        <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => (
            <button key={t.value} type="button" role="radio" aria-checked={theme.mode === t.value} onClick={() => theme.setMode(t.value)} className={`min-h-[44px] rounded-lg border px-2 text-sm font-semibold ${theme.mode === t.value ? 'border-zamrud-700 bg-zamrud-700 text-white' : 'border-zinc-300 dark:border-zamrud-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
