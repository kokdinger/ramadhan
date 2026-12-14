import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { customTaskId, MAX_CUSTOM_TRACKERS, useCustomTrackers } from '../hooks/useCustomTrackers';
import { useSubscription } from '../hooks/useSubscription';
import { formatDateID } from '../lib/premium';
import PremiumCta from './PremiumCta';

interface Props {
  doneMap: Record<string, boolean>;
  onToggle: (taskId: string) => void;
  /** true jika tanggal belum tiba atau di luar kalender. */
  disabled: boolean;
}

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';

export default function CustomTrackers({ doneMap, onToggle, disabled }: Props) {
  const sub = useSubscription();
  const ct = useCustomTrackers();
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  if (sub.loading || ct.loading) return <p className="text-sm opacity-60">Memuat tracker saya…</p>;

  if (!sub.hasAccess) {
    return (
      <section className={card} aria-label="Tracker saya (premium)">
        <h3 className="mb-1 font-semibold">Tracker saya <span className="ml-1 rounded-full bg-emas-300 px-2 py-0.5 text-xs font-bold text-zinc-900">Premium</span></h3>
        <p className="mb-3 text-sm opacity-70">
          Buat tracker kebiasaan Anda sendiri, misalnya "Dhuha" atau "Baca buku". Fitur ini khusus pengguna premium.
          {ct.trackers.length > 0 && ` Anda punya ${ct.trackers.length} tracker tersimpan yang aktif kembali saat premium diperpanjang.`}
        </p>
        <PremiumCta />
        <p className="mt-3 text-sm">
          Sudah punya kode?{' '}
          <Link to="/pengaturan#premium" className="font-semibold text-zamrud-700 underline dark:text-emas-400">Masukkan di Pengaturan</Link>
        </p>
      </section>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setAdding(true);
    const msg = await ct.add(label);
    setAdding(false);
    if (msg) setError(msg);
    else setLabel('');
  }

  async function remove(id: number, name: string) {
    if (!window.confirm(`Hapus tracker "${name}"? Riwayat centangnya tidak akan tampil lagi.`)) return;
    const msg = await ct.remove(id);
    if (msg) setError(msg);
  }

  return (
    <section className={card} aria-label="Tracker saya">
      <h3 className="mb-1 font-semibold">Tracker saya <span className="ml-1 rounded-full bg-emas-300 px-2 py-0.5 text-xs font-bold text-zinc-900">Premium</span></h3>
      {sub.isPremium && sub.premiumUntil && <p className="mb-2 text-xs opacity-60">Aktif sampai {formatDateID(sub.premiumUntil)}</p>}

      {ct.trackers.length === 0 ? (
        <p className="mb-3 text-sm opacity-70">Belum ada tracker. Tambahkan yang pertama di bawah.</p>
      ) : (
        <ul className="mb-3 space-y-1">
          {ct.trackers.map((t) => {
            const taskId = customTaskId(t.id);
            const checked = !!doneMap[taskId];
            return (
              <li key={t.id} className="flex items-center">
                <label className={`flex min-h-[52px] flex-1 cursor-pointer items-center gap-3 rounded-xl px-3 transition-colors ${checked ? 'bg-zamrud-50 dark:bg-zamrud-950' : ''} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}>
                  <input type="checkbox" className="h-6 w-6 shrink-0 accent-zamrud-600" checked={checked} disabled={disabled} onChange={() => onToggle(taskId)} />
                  <span className={checked ? 'opacity-60 line-through' : ''}>{t.label}</span>
                </label>
                <button type="button" onClick={() => void remove(t.id, t.label)} aria-label={`Hapus tracker ${t.label}`} className="min-h-[44px] rounded-lg px-3 text-sm text-red-600 dark:text-red-300">Hapus</button>
              </li>
            );
          })}
        </ul>
      )}

      {ct.trackers.length < MAX_CUSTOM_TRACKERS && (
        <form onSubmit={(e) => void submit(e)} className="flex gap-2">
          <label htmlFor="tracker-baru" className="sr-only">Nama tracker baru</label>
          <input id="tracker-baru" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} placeholder="Nama tracker baru" className="min-h-[44px] flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 dark:border-zamrud-700 dark:bg-zamrud-950 dark:text-zinc-100" />
          <button type="submit" disabled={adding || label.trim() === ''} className="min-h-[44px] rounded-lg bg-zamrud-700 px-4 font-semibold text-white disabled:opacity-60">Tambah</button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-300">{error}</p>}
      <p className="mt-2 text-xs opacity-60">Tracker saya tidak memengaruhi streak dan cincin progres.</p>
    </section>
  );
}
