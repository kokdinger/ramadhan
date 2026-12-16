import { useEffect, useState, type FormEvent } from 'react';
import Spinner from '../components/Spinner';
import { fetchAppSettings } from '../lib/appSettings';
import { supabase } from '../lib/supabase';
import type { AdminStats } from '../types/database';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';
const input =
  'min-h-[44px] w-full rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 dark:border-zamrud-700 dark:bg-zamrud-950 dark:text-zinc-100';

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [maxUsers, setMaxUsers] = useState('10000');
  const [enabled, setEnabled] = useState(true);
  const [announcement, setAnnouncement] = useState('');
  const [adminContact, setAdminContact] = useState('');
  const [premiumInfo, setPremiumInfo] = useState('');
  const [premiumUrl, setPremiumUrl] = useState('');
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [s, stats] = await Promise.all([fetchAppSettings(), supabase.rpc('admin_stats')]);
      if (!active) return;
      if (!s) setMissing(true);
      else {
        setMaxUsers(String(s.max_users));
        setEnabled(s.registration_enabled);
        setAnnouncement(s.announcement);
        setAdminContact(s.admin_contact);
        setPremiumInfo(s.premium_info);
        setPremiumUrl(s.premium_url ?? '');
      }
      if (!stats.error) setTotalUsers((stats.data as AdminStats).total_users);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const max = Number(maxUsers);
    if (!Number.isInteger(max) || max < 1 || max > 50000) {
      setMessage({ type: 'error', text: 'Batas pengguna harus bilangan bulat 1 sampai 50.000.' });
      return;
    }
    if (announcement.length > 300) {
      setMessage({ type: 'error', text: 'Pengumuman maksimal 300 karakter.' });
      return;
    }
    const url = premiumUrl.trim();
    if (url !== '' && !/^https?:\/\/[^\s]+$/i.test(url)) {
      setMessage({ type: 'error', text: 'Tautan pembelian harus diawali http:// atau https:// dan tanpa spasi.' });
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from('app_settings')
      .update({
        max_users: max,
        registration_enabled: enabled,
        announcement: announcement.trim(),
        admin_contact: adminContact.trim(),
        premium_info: premiumInfo.trim(),
        premium_url: url,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)
      .select('id');
    setSaving(false);

    if (error) {
      const hint = /premium_url/i.test(error.message) ? ' Jalankan supabase/migrations/0008_fix_premium_tracker.sql agar kolom tautan pembelian tersedia.' : '';
      setMessage({ type: 'error', text: `Gagal menyimpan: ${error.message}.${hint}` });
    } else if (!data || data.length === 0) {
      setMessage({ type: 'error', text: 'Tidak ada baris yang diperbarui. Pastikan migrasi 0004_admin.sql sudah dijalankan dan akun ini admin.' });
    } else setMessage({ type: 'ok', text: 'Pengaturan tersimpan.' });
  }

  if (loading) return <Spinner />;

  if (missing) {
    return (
      <div className="px-4 py-8">
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          Tabel app_settings belum tersedia. Jalankan migrasi 0004_admin.sql di Supabase SQL Editor.
        </p>
      </div>
    );
  }

  const maxNum = Number(maxUsers);
  const belowCurrent = totalUsers !== null && Number.isInteger(maxNum) && maxNum < totalUsers;

  return (
    <form onSubmit={(e) => void save(e)} className="space-y-5 px-4 pb-8 pt-2" noValidate>
      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Pengaturan Aplikasi</h2>
        {totalUsers !== null && <p className="text-sm opacity-70">Pengguna terdaftar saat ini: {totalUsers.toLocaleString('id-ID')}</p>}
      </header>

      <section className={card}>
        <h3 className="mb-3 font-semibold">Pendaftaran</h3>
        <label className="flex min-h-[44px] items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-zamrud-600" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          Pendaftaran baru dibuka
        </label>
        <label className="mt-3 block text-sm font-medium" htmlFor="max-users">Batas jumlah pengguna</label>
        <input id="max-users" className={`${input} mt-1`} type="number" inputMode="numeric" min={1} max={50000} value={maxUsers} onChange={(e) => setMaxUsers(e.target.value)} />
        <p className="mt-1 text-xs opacity-60">
          Maksimum 50.000, sesuai batas pengguna aktif bulanan paket gratis Supabase. Pengguna lama tidak dihapus jika batas diturunkan.
        </p>
        {belowCurrent && (
          <p role="status" className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
            Batas ini lebih kecil dari jumlah pengguna sekarang, sehingga pendaftaran baru otomatis tertutup.
          </p>
        )}
      </section>

      <section className={card}>
        <h3 className="mb-1 font-semibold">Pengumuman</h3>
        <p className="mb-2 text-xs opacity-60">Tampil sebagai spanduk di atas aplikasi untuk semua pengguna. Kosongkan untuk menyembunyikan.</p>
        <textarea
          className={`${input} min-h-[96px] py-2`}
          maxLength={300}
          value={announcement}
          onChange={(e) => setAnnouncement(e.target.value)}
          aria-label="Teks pengumuman"
        />
        <p className="text-right text-xs opacity-60">{announcement.length}/300</p>
      </section>

      <section className={card}>
        <h3 className="mb-1 font-semibold">Premium: kontak dan info</h3>
        <p className="mb-2 text-xs opacity-60">Tampil untuk pengguna di halaman Pengaturan dan di fitur premium.</p>
        <label htmlFor="admin-contact" className="text-sm font-medium">Kontak admin</label>
        <input id="admin-contact" className={`${input} mb-1 mt-1`} maxLength={200} placeholder="Nomor WhatsApp (0812…) atau tautan https://…" value={adminContact} onChange={(e) => setAdminContact(e.target.value)} />
        <p className="mb-3 text-xs opacity-60">Nomor telepon otomatis menjadi tombol WhatsApp.</p>
        <label htmlFor="premium-info" className="text-sm font-medium">Info harga dan manfaat</label>
        <textarea id="premium-info" className={`${input} mt-1 min-h-[96px] py-2`} maxLength={500} placeholder="Mis. Premium Rp25.000 per bulan: tracker kustom tanpa batas." value={premiumInfo} onChange={(e) => setPremiumInfo(e.target.value)} />
        <p className="text-right text-xs opacity-60">{premiumInfo.length}/500</p>
        <label htmlFor="premium-url" className="mt-3 block text-sm font-medium">Tautan pembelian langganan</label>
        <input id="premium-url" className={`${input} mt-1`} maxLength={500} placeholder="https://checkout.contoh.com/premium" value={premiumUrl} onChange={(e) => setPremiumUrl(e.target.value)} />
        <p className="mt-1 text-xs opacity-60">
          Muncul sebagai tombol &quot;Langganan premium&quot; di Pengaturan dan halaman fitur terkunci. Kontak admin di atas hanya dipakai untuk laporan kendala/error.
        </p>
      </section>

      {message && (
        <p role={message.type === 'error' ? 'alert' : 'status'} className={`rounded-lg p-3 text-sm ${message.type === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200' : 'bg-zamrud-50 text-zamrud-800 dark:bg-zamrud-900 dark:text-zamrud-100'}`}>
          {message.text}
        </p>
      )}

      <button type="submit" disabled={saving} className="min-h-[48px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60">
        {saving ? 'Menyimpan…' : 'Simpan pengaturan'}
      </button>
    </form>
  );
}
