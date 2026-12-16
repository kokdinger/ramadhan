import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useIsAdmin } from '../hooks/useIsAdmin';
import { useSubscription } from '../hooks/useSubscription';
import { fetchAppSettings } from '../lib/appSettings';

function dismissKey(text: string): string {
  return `pengumuman-ditutup:${text}`;
}

function useAnnouncement(): { text: string; dismiss: () => void } | null {
  const [text, setText] = useState('');
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchAppSettings().then((s) => {
      if (!active || !s?.announcement) return;
      setText(s.announcement);
      try {
        setHidden(sessionStorage.getItem(dismissKey(s.announcement)) === '1');
      } catch {
        setHidden(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (!text || hidden) return null;
  return {
    text,
    dismiss: () => {
      setHidden(true);
      try {
        sessionStorage.setItem(dismissKey(text), '1');
      } catch {
        /* abaikan */
      }
    },
  };
}

const NAV = [
  { to: '/dashboard', label: 'Beranda', premium: false },
  { to: '/tracker', label: 'Tracker', premium: false },
  { to: '/khatam', label: 'Khatam', premium: true },
  { to: '/tadabbur', label: 'Tadabbur', premium: true },
  { to: '/lainnya', label: 'Lainnya', premium: false },
] as const;

/** Halaman yang dijangkau lewat menu Lainnya; tab Lainnya tetap menyala di sana. */
const MORE_PATHS = ['/lainnya', '/jurnal', '/grup', '/ramadan', '/pengaturan', '/admin'];

function isMoreActive(pathname: string): boolean {
  return MORE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export default function AppShell() {
  const { user, signOut } = useAuth();
  const isAdmin = useIsAdmin();
  const { hasAccess, loading: subLoading } = useSubscription();
  const announcement = useAnnouncement();
  const { pathname } = useLocation();
  const nama = (user?.user_metadata?.nama as string | undefined) ?? user?.email ?? '';

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col">
      <header className="flex items-center justify-between gap-2 px-4 py-3">
        <span className="truncate text-sm font-semibold text-zamrud-800 dark:text-zamrud-200">{nama}</span>
        <div className="flex items-center">
          <Link
            to="/pengaturan"
            className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-zamrud-700 hover:bg-zamrud-50 dark:text-emas-400 dark:hover:bg-zamrud-900"
          >
            Pengaturan
          </Link>
          {isAdmin === true && (
            <Link
              to="/admin"
              className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-zamrud-700 hover:bg-zamrud-50 dark:text-emas-400 dark:hover:bg-zamrud-900"
            >
              Admin
            </Link>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="min-h-[44px] rounded-lg px-3 text-sm font-medium text-zamrud-700 hover:bg-zamrud-50 dark:text-emas-400 dark:hover:bg-zamrud-900"
          >
            Keluar
          </button>
        </div>
      </header>

      {announcement && (
        <div role="status" className="mx-4 mb-2 flex items-start justify-between gap-2 rounded-lg bg-emas-300/40 p-3 text-sm dark:bg-emas-600/30">
          <span>{announcement.text}</span>
          <button type="button" onClick={announcement.dismiss} aria-label="Tutup pengumuman" className="min-h-[44px] min-w-[44px] text-lg leading-none">
            ×
          </button>
        </div>
      )}

      <div className="flex-1 pb-20">
        <Outlet />
      </div>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 border-t border-zinc-200 bg-white/95 backdrop-blur dark:border-zamrud-800 dark:bg-zamrud-950/95"
      >
        <ul className="mx-auto flex max-w-2xl">
          {NAV.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-[56px] items-center justify-center text-xs font-medium ${
                    (item.to === '/lainnya' ? isMoreActive(pathname) : isActive)
                      ? 'text-zamrud-700 dark:text-emas-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`
                }
              >
                {item.label}
                {item.premium && !hasAccess && !subLoading && (
                  <>
                    <span aria-hidden="true" className="ml-0.5">🔒</span>
                    <span className="sr-only"> (premium)</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
