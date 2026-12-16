import { Link } from 'react-router-dom';
import { useIsAdmin } from '../hooks/useIsAdmin';
import { useSubscription } from '../hooks/useSubscription';

interface Item {
  to: string;
  title: string;
  desc: string;
  premium?: boolean;
}

const ITEMS: Item[] = [
  { to: '/ramadan', title: 'Ramadan Companion', desc: 'Hitung mundur berbuka, pengingat sahur, dan doa harian.' },
  { to: '/jurnal', title: 'Jurnal refleksi', desc: 'Riwayat refleksi tadabbur dan ekspor ke PDF.', premium: true },
  { to: '/grup', title: 'Grup tadarus', desc: 'Tadarus bersama keluarga dan teman, lihat progres bersama.', premium: true },
  { to: '/pengaturan', title: 'Pengaturan', desc: 'Akun, kata sandi, premium, dan tampilan.' },
];

export default function MorePage() {
  const sub = useSubscription();
  const isAdmin = useIsAdmin();
  const items: Item[] = isAdmin ? [...ITEMS, { to: '/admin', title: 'Admin', desc: 'Kelola kalender, konten, premium, dan pengaturan aplikasi.' }] : ITEMS;

  return (
    <div className="space-y-4 px-4 pb-6 pt-2">
      <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Lainnya</h2>
      <ul className="space-y-3">
        {items.map((it) => (
          <li key={it.to}>
            <Link to={it.to} className="block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 hover:ring-zamrud-400 dark:bg-zamrud-900 dark:ring-zamrud-800">
              <p className="font-semibold">
                {it.title}
                {it.premium && !sub.loading && !sub.hasAccess && (
                  <>
                    <span aria-hidden="true" className="ml-1">🔒</span>
                    <span className="sr-only"> (premium)</span>
                  </>
                )}
              </p>
              <p className="text-sm opacity-70">{it.desc}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
