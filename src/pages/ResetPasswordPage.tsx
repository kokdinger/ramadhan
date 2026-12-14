import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import PasswordForm from '../components/PasswordForm';
import Spinner from '../components/Spinner';
import { useAuth } from '../hooks/useAuth';

/** Tujuan tautan di email "lupa kata sandi". Sesi dibuat otomatis oleh tautan tersebut. */
export default function ResetPasswordPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) return <Spinner />;

  if (!user) {
    return (
      <AuthLayout title="Tautan tidak valid">
        <p className="mb-4 text-sm">Tautan sudah kedaluwarsa atau sudah dipakai. Minta tautan baru.</p>
        <Link to="/lupa-sandi" className="font-semibold text-zamrud-700 underline dark:text-emas-400">Minta tautan baru</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Atur kata sandi baru">
      <PasswordForm submitLabel="Simpan dan lanjutkan" onSuccess={() => setTimeout(() => navigate('/dashboard', { replace: true }), 800)} />
    </AuthLayout>
  );
}
