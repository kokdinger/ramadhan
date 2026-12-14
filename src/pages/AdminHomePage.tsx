import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAppSettings } from '../lib/appSettings';
import { loadCalendarDetailed } from '../lib/calendar';
import { addDays, todayISO } from '../lib/hijri';
import { isDayComplete, TOTAL_DAYS } from '../lib/tadabburContent';
import { fetchTadabburDetailed } from '../lib/tadabburLoad';
import { supabase } from '../lib/supabase';
import type { AdminStats, AppSettingsRow } from '../types/database';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';

const CODE_MANAGED: { what: string; where: string }[] = [
  { what: 'Daftar tugas ibadah harian', where: 'src/lib/tasks.ts' },
  { what: 'Ambang hari aktif untuk streak', where: 'STREAK_MIN_RATIO di src/lib/streak.ts' },
  { what: 'Jumlah halaman mushaf dan pembagian juz', where: 'src/lib/khatam.ts' },
  { what: 'Isi bawaan konten tadabbur (cadangan)', where: 'public/content/tadabbur-30.json (hasil unduhan editor Tadabbur)' },
  { what: 'Warna dan tema', where: 'tailwind.config.ts' },
  { what: 'Menambah atau mencabut admin', where: 'SQL: tabel admins (lihat 0003_fase4.sql)' },
  { what: 'Melihat atau menghapus data pengguna tertentu', where: 'Supabase Table Editor' },
];

export default function AdminHomePage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [settings, setSettings] = useState<AppSettingsRow | null>(null);
  const [calStatus, setCalStatus] = useState('Memuat…');
  const [tadStatus, setTadStatus] = useState('Memuat…');

  useEffect(() => {
    let active = true;
    void (async () => {
      const [s, a, c, t] = await Promise.allSettled([
        supabase.rpc('admin_stats'),
        fetchAppSettings(),
        loadCalendarDetailed(),
        fetchTadabburDetailed(true),
      ]);
      if (!active) return;

      if (s.status === 'fulfilled' && !s.value.error) setStats(s.value.data);
      if (a.status === 'fulfilled') setSettings(a.value);

      if (c.status === 'fulfilled') {
        const today = todayISO();
        const pending = c.value.months.filter(
          (m) => !m.confirmed && addDays(m.startGregorian, m.length - 1) >= today,
        ).length;
        setCalStatus(pending === 0 ? 'Semua bulan mendatang sudah dikonfirmasi' : `${pending} bulan mendatang belum dikonfirmasi`);
      } else setCalStatus('Gagal memuat');

      if (t.status === 'fulfilled') {
        setTadStatus(`${t.value.days.filter(isDayComplete).length} dari ${TOTAL_DAYS} hari lengkap, ${t.value.overridden.size} diubah admin`);
      } else setTadStatus('Gagal memuat');
    })();
    return () => {
      active = false;
    };
  }, []);

  const max = settings?.max_users ?? 10000;
  const regStatus = !settings
    ? 'Belum tersedia (jalankan 0004_admin.sql)'
    : !settings.registration_enabled
      ? 'Pendaftaran ditutup manual'
      : stats && stats.total_users >= settings.max_users
        ? 'Kuota penuh'
        : 'Pendaftaran dibuka';

  const items = [
    { to: '/admin/kalender', title: 'Kalender Hijriah', desc: 'Awal bulan, panjang bulan, dan status isbat.', status: calStatus },
    { to: '/admin/tadabbur', title: 'Konten Tadabbur', desc: 'Ayat, kosakata, struktur, refleksi 30 hari, dan unggah audio. Langsung tayang tanpa deploy ulang.', status: tadStatus },
    { to: '/admin/premium', title: 'Premium dan Kode Aktivasi', desc: 'Buat kode aktivasi dengan masa aktif, lihat pengguna premium, beri atau cabut premium.', status: stats ? `${stats.premium_active} pengguna premium aktif, ${stats.codes_unused} kode belum dipakai` : 'Jalankan 0005_premium_audio_konten.sql' },
    { to: '/admin/pengaturan', title: 'Pengaturan Aplikasi', desc: 'Batas pengguna, buka atau tutup pendaftaran, dan pengumuman.', status: regStatus },
  ];

  return (
    <div className="space-y-5 px-4 pb-8 pt-2">
      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Admin</h2>
        <p className="text-sm opacity-70">Yang bisa Anda atur dari sini, dan yang masih lewat kode.</p>
      </header>

      <section aria-label="Statistik" className="grid grid-cols-2 gap-3">
        {[
          { label: 'Pengguna terdaftar', value: stats ? `${stats.total_users.toLocaleString('id-ID')} / ${max.toLocaleString('id-ID')}` : '–' },
          { label: 'Baru 7 hari', value: stats ? stats.new_7d.toLocaleString('id-ID') : '–' },
          { label: 'Aktif 7 hari', value: stats ? stats.active_7d.toLocaleString('id-ID') : '–' },
          { label: 'Ukuran database', value: stats ? `${stats.db_mb} MB / 500 MB` : '–' },
          { label: 'Premium aktif', value: stats?.premium_active !== undefined ? String(stats.premium_active) : '–' },
          { label: 'Kode belum dipakai', value: stats?.codes_unused !== undefined ? String(stats.codes_unused) : '–' },
        ].map((x) => (
          <div key={x.label} className={card}>
            <p className="text-xs opacity-60">{x.label}</p>
            <p className="text-lg font-bold">{x.value}</p>
          </div>
        ))}
      </section>
      {!stats && (
        <p className="text-xs opacity-60">Statistik muncul setelah migrasi 0004_admin.sql dijalankan.</p>
      )}

      <section aria-label="Bisa diedit di sini">
        <h3 className="mb-2 font-semibold">Bisa diedit di sini</h3>
        <ul className="space-y-3">
          {items.map((it) => (
            <li key={it.to}>
              <Link to={it.to} className={`${card} block min-h-[44px] hover:ring-zamrud-400`}>
                <p className="font-semibold">{it.title} ›</p>
                <p className="text-sm opacity-70">{it.desc}</p>
                <p className="mt-1 text-xs font-medium text-emas-600 dark:text-emas-400">{it.status}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Dikelola lewat kode atau SQL" className={card}>
        <h3 className="mb-2 font-semibold">Dikelola lewat kode atau SQL</h3>
        <dl className="space-y-2 text-sm">
          {CODE_MANAGED.map((x) => (
            <div key={x.what}>
              <dt className="font-medium">{x.what}</dt>
              <dd className="opacity-70">{x.where}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
