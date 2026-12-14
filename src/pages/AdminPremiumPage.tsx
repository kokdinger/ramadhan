import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Spinner from '../components/Spinner';
import { buildActivationMessage, formatDateTimeID, premiumActive } from '../lib/premium';
import { supabase } from '../lib/supabase';
import type { AdminCodeRow, AdminPremiumRow } from '../types/database';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';
const input = 'min-h-[44px] w-full rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 dark:border-zamrud-700 dark:bg-zamrud-950 dark:text-zinc-100';
const btn = 'min-h-[44px] rounded-lg border border-zinc-300 px-3 text-sm font-semibold dark:border-zamrud-700';
const DURATIONS = [30, 90, 180, 365];

function rpcMessage(message: string): string {
  if (message.includes('USER_NOT_FOUND')) return 'Email tidak terdaftar.';
  if (message.includes('FORBIDDEN')) return 'Akun ini bukan admin.';
  if (message.includes('BAD_DAYS')) return 'Masa aktif harus 1 sampai 3650 hari.';
  if (message.includes('BAD_COUNT')) return 'Jumlah kode harus 1 sampai 50.';
  if (message.includes('does not exist') || message.includes('Could not find')) return 'Fungsi belum ada. Jalankan 0005_premium_audio_konten.sql.';
  return message;
}

export default function AdminPremiumPage() {
  const [codes, setCodes] = useState<AdminCodeRow[]>([]);
  const [premium, setPremium] = useState<AdminPremiumRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [showUsed, setShowUsed] = useState(false);

  const [count, setCount] = useState('1');
  const [days, setDays] = useState('30');
  const [note, setNote] = useState('');
  const [fresh, setFresh] = useState<{ code: string; days: number }[]>([]);

  const [grantEmail, setGrantEmail] = useState('');
  const [grantDays, setGrantDays] = useState('30');

  const load = useCallback(async () => {
    const [c, p] = await Promise.all([
      supabase.rpc('admin_list_codes', { p_limit: 200 }),
      supabase.rpc('admin_list_premium'),
    ]);
    if (c.error) setMessage({ type: 'error', text: rpcMessage(c.error.message) });
    else setCodes(c.data);
    if (!p.error) setPremium(p.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function ok(text: string) {
    setMessage({ type: 'ok', text });
  }
  function fail(text: string) {
    setMessage({ type: 'error', text });
  }

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      ok(`${what} disalin.`);
    } catch {
      fail('Tidak bisa menyalin otomatis. Salin manual.');
    }
  }

  async function generate(e: FormEvent) {
    e.preventDefault();
    const n = Number(count);
    const d = Number(days);
    if (!Number.isInteger(n) || n < 1 || n > 50) return fail('Jumlah kode 1 sampai 50.');
    if (!Number.isInteger(d) || d < 1 || d > 3650) return fail('Masa aktif 1 sampai 3650 hari.');
    setBusy(true);
    setMessage(null);
    const { data, error } = await supabase.rpc('admin_generate_codes', { p_count: n, p_days: d, p_note: note.trim() });
    setBusy(false);
    if (error) return fail(rpcMessage(error.message));
    setFresh(data.map((code) => ({ code, days: d })));
    setNote('');
    ok(`${data.length} kode dibuat.`);
    await load();
  }

  async function deleteCode(row: AdminCodeRow) {
    if (!window.confirm(`Hapus kode ${row.code}?`)) return;
    const { error } = await supabase.rpc('admin_delete_code', { p_id: row.id });
    if (error) return fail(rpcMessage(error.message));
    setFresh((f) => f.filter((x) => x.code !== row.code));
    await load();
  }

  async function grant(email: string, d: number) {
    setBusy(true);
    setMessage(null);
    const { data, error } = await supabase.rpc('admin_grant_premium', { p_email: email.trim(), p_days: d });
    setBusy(false);
    if (error) return fail(rpcMessage(error.message));
    ok(`Premium ${email.trim()} aktif sampai ${formatDateTimeID(data)}.`);
    await load();
  }

  async function revoke(email: string) {
    if (!window.confirm(`Cabut premium ${email}?`)) return;
    const { error } = await supabase.rpc('admin_revoke_premium', { p_email: email });
    if (error) return fail(rpcMessage(error.message));
    ok('Premium dicabut.');
    await load();
  }

  if (loading) return <Spinner />;

  const shownCodes = showUsed ? codes : codes.filter((c) => c.used_at === null);

  return (
    <div className="space-y-5 px-4 pb-8 pt-2">
      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Premium dan kode aktivasi</h2>
        <p className="text-sm opacity-70">Buat kode setelah pembayaran, lalu kirim ke pengguna. Masa aktif dihitung sejak kode ditukar, dan menumpuk jika pengguna masih premium.</p>
      </header>

      {message && (
        <p role={message.type === 'error' ? 'alert' : 'status'} className={`rounded-lg p-3 text-sm ${message.type === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200' : 'bg-zamrud-50 text-zamrud-800 dark:bg-zamrud-900 dark:text-zamrud-100'}`}>{message.text}</p>
      )}

      <section className={card} aria-label="Buat kode">
        <h3 className="mb-3 font-semibold">Buat kode aktivasi</h3>
        <form onSubmit={(e) => void generate(e)} noValidate>
          <label htmlFor="jml" className="text-sm font-medium">Jumlah kode</label>
          <input id="jml" className={`${input} mb-3 mt-1`} type="number" inputMode="numeric" min={1} max={50} value={count} onChange={(e) => setCount(e.target.value)} />
          <label htmlFor="hari" className="text-sm font-medium">Masa aktif (hari)</label>
          <input id="hari" className={`${input} mt-1`} type="number" inputMode="numeric" min={1} max={3650} value={days} onChange={(e) => setDays(e.target.value)} />
          <div className="mb-3 mt-2 flex flex-wrap gap-2">
            {DURATIONS.map((d) => (
              <button key={d} type="button" onClick={() => setDays(String(d))} className={btn}>{d} hari</button>
            ))}
          </div>
          <label htmlFor="cat" className="text-sm font-medium">Catatan (mis. nama pembeli)</label>
          <input id="cat" className={`${input} mb-3 mt-1`} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="submit" disabled={busy} className="min-h-[48px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60">
            {busy ? 'Membuat…' : 'Buat kode'}
          </button>
        </form>

        {fresh.length > 0 && (
          <div className="mt-4 space-y-2" aria-label="Kode baru">
            <p className="text-sm font-semibold">Kode baru:</p>
            {fresh.map((f) => (
              <div key={f.code} className="rounded-lg bg-zamrud-50 p-3 dark:bg-zamrud-950">
                <p className="font-mono text-lg font-bold tracking-wider">{f.code}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  <button type="button" className={btn} onClick={() => void copy(f.code, 'Kode')}>Salin kode</button>
                  <button type="button" className={btn} onClick={() => void copy(buildActivationMessage(f.code, f.days), 'Pesan')}>Salin pesan untuk pembeli</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={card} aria-label="Daftar kode">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-semibold">Kode ({shownCodes.length})</h3>
          <label className="flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-zamrud-600" checked={showUsed} onChange={(e) => setShowUsed(e.target.checked)} />
            Tampilkan yang terpakai
          </label>
        </div>
        {shownCodes.length === 0 ? (
          <p className="text-sm opacity-70">Tidak ada kode.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zamrud-800">
            {shownCodes.map((c) => (
              <li key={c.id} className="py-2">
                <p className="font-mono font-semibold">{c.code} <span className="font-sans text-xs font-normal opacity-60">· {c.duration_days} hari</span></p>
                {c.note && <p className="text-sm opacity-70">{c.note}</p>}
                {c.used_at ? (
                  <p className="text-xs opacity-60">Dipakai {c.used_by_email ?? 'pengguna dihapus'} · {formatDateTimeID(c.used_at)}</p>
                ) : (
                  <div className="mt-1 flex flex-wrap gap-2">
                    <span className="self-center text-xs font-medium text-emas-600 dark:text-emas-400">Belum dipakai</span>
                    <button type="button" className={btn} onClick={() => void copy(buildActivationMessage(c.code, c.duration_days), 'Pesan')}>Salin pesan</button>
                    <button type="button" className={`${btn} text-red-600 dark:text-red-300`} onClick={() => void deleteCode(c)}>Hapus</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card} aria-label="Pengguna premium">
        <h3 className="mb-2 font-semibold">Pengguna premium</h3>
        {premium.length === 0 ? (
          <p className="mb-3 text-sm opacity-70">Belum ada.</p>
        ) : (
          <ul className="mb-4 divide-y divide-zinc-100 dark:divide-zamrud-800">
            {premium.map((p) => {
              const active = premiumActive(p.premium_until);
              return (
                <li key={p.user_id} className="py-2">
                  <p className="font-semibold">{p.nama ?? p.email ?? p.user_id}</p>
                  {p.email && <p className="text-xs opacity-60">{p.email}</p>}
                  <p className={`text-sm ${active ? 'text-zamrud-700 dark:text-emas-400' : 'opacity-60'}`}>{active ? 'Aktif' : 'Berakhir'} sampai {formatDateTimeID(p.premium_until)}</p>
                  {p.email && (
                    <div className="mt-1 flex gap-2">
                      <button type="button" disabled={busy} className={btn} onClick={() => void grant(p.email ?? '', 30)}>+30 hari</button>
                      <button type="button" className={`${btn} text-red-600 dark:text-red-300`} onClick={() => void revoke(p.email ?? '')}>Cabut</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <h4 className="mb-2 text-sm font-semibold">Beri atau perpanjang langsung lewat email</h4>
        <div className="grid grid-cols-3 gap-2">
          <input aria-label="Email pengguna" className={`${input} col-span-2`} type="email" placeholder="email@pengguna.com" value={grantEmail} onChange={(e) => setGrantEmail(e.target.value)} />
          <input aria-label="Jumlah hari" className={input} type="number" inputMode="numeric" min={1} value={grantDays} onChange={(e) => setGrantDays(e.target.value)} />
        </div>
        <button type="button" disabled={busy || !grantEmail} onClick={() => void grant(grantEmail, Number(grantDays))} className="mt-2 min-h-[44px] w-full rounded-lg border border-zinc-300 text-sm font-semibold disabled:opacity-50 dark:border-zamrud-700">
          Beri premium
        </button>
      </section>
    </div>
  );
}
