import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { useGroupDetail } from '../hooks/useGroupDetail';
import { activityLabel, buildInviteMessage, khatamPercent, summarizeGroup } from '../lib/groups';
import { TOTAL_PAGES } from '../lib/khatam';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';
const btn = 'min-h-[44px] rounded-lg border border-zinc-300 px-3 text-sm font-semibold dark:border-zamrud-700';

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const d = useGroupDetail(id);
  const [msg, setMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  if (d.loading) return <Spinner label="Memuat grup…" />;

  if (d.error || !d.group) {
    return (
      <div className="px-4 py-10 text-center">
        <p role="alert" className="mb-3 text-sm">{d.error ?? 'Grup tidak ditemukan.'}</p>
        <Link to="/grup" className="font-semibold text-zamrud-700 underline dark:text-emas-400">Kembali ke daftar grup</Link>
      </div>
    );
  }

  const group = d.group;
  const isOwner = group.role === 'owner';
  const summary = summarizeGroup(d.members);
  const me = d.members.find((m) => m.is_me);

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMsg({ type: 'ok', text: `${what} disalin.` });
    } catch {
      setMsg({ type: 'error', text: 'Tidak bisa menyalin otomatis. Salin manual.' });
    }
  }

  async function act(run: () => Promise<string | null>, success?: string, after?: () => void) {
    setMsg(null);
    const m = await run();
    if (m) setMsg({ type: 'error', text: m });
    else {
      if (success) setMsg({ type: 'ok', text: success });
      after?.();
    }
  }

  const invite = group.invite_code ? buildInviteMessage(group.name, group.invite_code, window.location.origin) : '';

  return (
    <div className="space-y-5 px-4 pb-8 pt-2">
      <Link to="/grup" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-zamrud-700 dark:text-emas-400">← Semua grup</Link>

      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">{group.name}</h2>
        <p className="text-sm opacity-70">{group.member_count} anggota{isOwner ? ' · Anda pemilik' : ''}</p>
      </header>

      {msg && (
        <p role={msg.type === 'error' ? 'alert' : 'status'} className={`rounded-lg p-3 text-sm ${msg.type === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200' : 'bg-zamrud-50 text-zamrud-800 dark:bg-zamrud-900 dark:text-zamrud-100'}`}>{msg.text}</p>
      )}

      <section className={card} aria-label="Ringkasan bersama">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-60">Hari ini bersama</h3>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div><p className="text-2xl font-bold">{summary.readToday}</p><p className="text-xs opacity-70">membaca hari ini</p></div>
          <div><p className="text-2xl font-bold">{summary.pagesToday}</p><p className="text-xs opacity-70">halaman dibaca</p></div>
          <div><p className="text-2xl font-bold">{summary.avgPercent}%</p><p className="text-xs opacity-70">rata-rata khatam</p></div>
        </div>
        {summary.sharing < summary.members && (
          <p className="mt-2 text-xs opacity-60">Dihitung dari {summary.sharing} anggota yang membagikan progresnya.</p>
        )}
      </section>

      <section aria-label="Anggota">
        <h3 className="mb-2 font-semibold">Anggota</h3>
        <ul className="space-y-3">
          {d.members.map((m) => {
            const visible = m.share_progress || m.is_me;
            const pct = khatamPercent(m.khatam_pos);
            return (
              <li key={m.user_id} className={card}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">
                    {m.nama}
                    {m.is_me && <span className="ml-1 text-xs font-normal opacity-60">(Anda)</span>}
                    {m.role === 'owner' && <span className="ml-2 rounded-full bg-emas-300 px-2 py-0.5 text-xs font-bold text-zinc-900">Pemilik</span>}
                  </p>
                  {isOwner && !m.is_me && (
                    <button
                      type="button"
                      aria-label={`Keluarkan ${m.nama}`}
                      className="min-h-[44px] px-2 text-sm text-red-600 dark:text-red-300"
                      onClick={() => {
                        if (window.confirm(`Keluarkan ${m.nama} dari grup?`)) void act(() => d.kick(m.user_id), `${m.nama} dikeluarkan.`);
                      }}
                    >
                      Keluarkan
                    </button>
                  )}
                </div>

                {!visible ? (
                  <p className="mt-1 text-sm opacity-60">Anggota ini tidak membagikan progresnya.</p>
                ) : (
                  <>
                    {m.khatam_mulai === null ? (
                      <p className="mt-1 text-sm opacity-70">Belum mengatur target khatam.</p>
                    ) : (
                      <>
                        <div
                          className="mt-2 h-2 overflow-hidden rounded-full bg-zamrud-100 dark:bg-zamrud-800"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={pct}
                          aria-label={`Progres khatam ${m.nama}`}
                        >
                          <div className="h-full rounded-full bg-zamrud-600 transition-[width] duration-700 motion-reduce:transition-none dark:bg-zamrud-400" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="mt-1 text-sm">
                          Halaman {m.khatam_pos ?? 0}/{TOTAL_PAGES} ({pct}%)
                          {(m.pages_today ?? 0) > 0 && <span className="ml-2 font-medium text-zamrud-700 dark:text-emas-400">+{m.pages_today} hari ini</span>}
                        </p>
                      </>
                    )}
                    <p className="mt-1 text-xs opacity-70">
                      🔥 {m.current_streak ?? 0} hari beruntun · {activityLabel(m.last_active_date, d.today)} · {m.reflections ?? 0} refleksi
                    </p>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {isOwner && group.invite_code && (
        <section className={card} aria-label="Undang anggota">
          <h3 className="mb-2 font-semibold">Undang anggota</h3>
          <p className="font-mono text-2xl font-bold tracking-wider">{group.invite_code}</p>
          <p className="mb-3 text-xs opacity-60">Penerima perlu akun premium untuk bergabung.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => void copy(group.invite_code ?? '', 'Kode')}>Salin kode</button>
            <button type="button" className={btn} onClick={() => void copy(invite, 'Pesan undangan')}>Salin pesan undangan</button>
            <a className={`${btn} flex items-center`} href={`https://wa.me/?text=${encodeURIComponent(invite)}`} target="_blank" rel="noopener noreferrer">Bagikan lewat WhatsApp</a>
          </div>
          <button
            type="button"
            className="mt-3 min-h-[44px] text-sm underline"
            onClick={() => {
              if (window.confirm('Buat kode baru? Kode lama tidak bisa dipakai lagi, anggota yang sudah bergabung tidak terpengaruh.')) {
                void act(() => d.regenerate(), 'Kode undangan diganti.');
              }
            }}
          >
            Ganti kode undangan
          </button>
        </section>
      )}

      <section className={card} aria-label="Pengaturan grup">
        <h3 className="mb-2 font-semibold">Pengaturan saya di grup ini</h3>
        <label className="flex min-h-[44px] items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5 accent-zamrud-600"
            checked={me?.share_progress ?? group.share_progress}
            onChange={(e) => void act(() => d.setSharing(e.target.checked), e.target.checked ? 'Progres Anda kini terlihat anggota.' : 'Progres Anda kini disembunyikan.')}
          />
          Bagikan progres khatam, streak, dan jumlah refleksi saya
        </label>
        <p className="mb-3 text-xs opacity-60">Isi refleksi tidak pernah dibagikan, hanya jumlahnya.</p>

        {isOwner ? (
          <button
            type="button"
            className={`${btn} text-red-600 dark:text-red-300`}
            onClick={() => {
              if (window.confirm(`Hapus grup "${group.name}" untuk semua anggota? Tindakan ini tidak bisa dibatalkan.`)) {
                void act(() => d.remove(), undefined, () => navigate('/grup', { replace: true }));
              }
            }}
          >
            Hapus grup
          </button>
        ) : (
          <button
            type="button"
            className={`${btn} text-red-600 dark:text-red-300`}
            onClick={() => {
              if (window.confirm(`Keluar dari grup "${group.name}"?`)) void act(() => d.leave(), undefined, () => navigate('/grup', { replace: true }));
            }}
          >
            Keluar dari grup
          </button>
        )}
      </section>
    </div>
  );
}
