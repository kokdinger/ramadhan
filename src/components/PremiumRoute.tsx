import { Link, Outlet, useLocation } from 'react-router-dom';
import { useSubscription } from '../hooks/useSubscription';
import { formatDateID } from '../lib/premium';
import PremiumCta from './PremiumCta';
import Spinner from './Spinner';

const FEATURES: Record<string, { title: string; desc: string }> = {
  '/khatam': {
    title: 'Target Khatam',
    desc: 'Target khatam Al-Qur’an dengan jadwal adaptif, grafik progres, dan catatan bacaan harian.',
  },
  '/tadabbur': {
    title: 'Tadabbur Harian',
    desc: 'Ayat, bedah kosakata dan struktur, audio pelafalan, dan form refleksi setiap hari.',
  },
  '/jurnal': {
    title: 'Jurnal Refleksi',
    desc: 'Riwayat seluruh refleksi tadabbur Anda dan ekspor ke PDF.',
  },
  '/grup': {
    title: 'Grup Tadarus',
    desc: 'Tadarus bersama keluarga dan teman, saling melihat progres khatam.',
  },
};

/** Pembungkus rute fitur premium: tampilkan isi jika punya akses, selain itu halaman terkunci. */
export default function PremiumRoute() {
  const sub = useSubscription();
  const { pathname } = useLocation();

  if (sub.loading) return <Spinner />;
  if (sub.hasAccess) return <Outlet />;

  const match = Object.entries(FEATURES).find(([key]) => pathname === key || pathname.startsWith(`${key}/`));
  const f = match?.[1] ?? { title: 'Fitur ini', desc: '' };

  return (
    <div className="space-y-4 px-4 pb-8 pt-4">
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-emas-600 dark:text-emas-400">Fitur premium</p>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">{f.title} khusus pengguna premium</h2>
        {f.desc && <p className="mt-1 text-sm opacity-80">{f.desc}</p>}
        {sub.premiumUntil && (
          <p className="mt-2 text-sm text-emas-600 dark:text-emas-400">Premium Anda berakhir pada {formatDateID(sub.premiumUntil)}. Data Anda tetap tersimpan dan terbuka lagi setelah diperpanjang.</p>
        )}

        <div className="my-4 rounded-lg bg-zamrud-50 p-3 text-sm dark:bg-zamrud-950">
          <p className="mb-1 font-semibold">Yang termasuk premium:</p>
          <ul className="list-disc pl-5">
            <li>Target khatam</li>
            <li>Tadabbur harian</li>
            <li>Jurnal refleksi dan ekspor PDF</li>
            <li>Grup tadarus</li>
            <li>Tracker kustom buatan sendiri</li>
          </ul>
          <p className="mt-2 opacity-70">Tracker ibadah harian bawaan tetap gratis.</p>
        </div>

        <PremiumCta />

        <p className="mt-4 text-sm">
          Sudah punya kode aktivasi?{' '}
          <Link to="/pengaturan#premium" className="font-semibold text-zamrud-700 underline dark:text-emas-400">
            Masukkan di Pengaturan
          </Link>
        </p>
      </div>
      <Link to="/tracker" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-zamrud-700 underline dark:text-emas-400">
        Kembali ke tracker
      </Link>
    </div>
  );
}
