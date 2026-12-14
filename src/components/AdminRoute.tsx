import { Link, Outlet, useLocation } from 'react-router-dom';
import { useIsAdmin } from '../hooks/useIsAdmin';
import Spinner from './Spinner';

/** Pembungkus semua halaman /admin: hanya untuk admin. */
export default function AdminRoute() {
  const isAdmin = useIsAdmin();
  const { pathname } = useLocation();

  if (isAdmin === null) return <Spinner />;

  if (!isAdmin) {
    return (
      <div className="px-4 py-10 text-center">
        <h2 className="mb-2 text-xl font-bold">Akses ditolak</h2>
        <p className="mb-4 text-sm opacity-70">Akun ini bukan admin.</p>
        <Link to="/dashboard" className="font-semibold text-zamrud-700 underline dark:text-emas-400">
          Kembali
        </Link>
      </div>
    );
  }

  return (
    <>
      {pathname !== '/admin' && (
        <div className="px-4 pt-1">
          <Link to="/admin" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-zamrud-700 dark:text-emas-400">
            ← Menu admin
          </Link>
        </div>
      )}
      <Outlet />
    </>
  );
}
