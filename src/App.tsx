import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import PagePlaceholder from './components/PagePlaceholder';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import PremiumRoute from './components/PremiumRoute';
import { useTheme } from './hooks/useTheme';
import AdminCalendarPage from './pages/AdminCalendarPage';
import AdminHomePage from './pages/AdminHomePage';
import AdminPremiumPage from './pages/AdminPremiumPage';
import AdminSettingsPage from './pages/AdminSettingsPage';
import AdminTadabburPage from './pages/AdminTadabburPage';
import KhatamPage from './pages/KhatamPage';
import DashboardPage from './pages/DashboardPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import JurnalPage from './pages/JurnalPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SettingsPage from './pages/SettingsPage';
import TadabburPage from './pages/TadabburPage';
import TrackerPage from './pages/TrackerPage';

export default function App() {
  useTheme();
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/lupa-sandi" element={<ForgotPasswordPage />} />
      </Route>

      <Route path="/atur-sandi" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/pengaturan" element={<SettingsPage />} />
          <Route path="/tracker" element={<TrackerPage />} />
          <Route path="/admin" element={<AdminRoute />}>
            <Route index element={<AdminHomePage />} />
            <Route path="kalender" element={<AdminCalendarPage />} />
            <Route path="tadabbur" element={<AdminTadabburPage />} />
            <Route path="premium" element={<AdminPremiumPage />} />
            <Route path="pengaturan" element={<AdminSettingsPage />} />
          </Route>
          <Route element={<PremiumRoute />}>
            <Route path="/khatam" element={<KhatamPage />} />
            <Route path="/tadabbur" element={<TadabburPage />} />
            <Route path="/jurnal" element={<JurnalPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<PagePlaceholder title="Halaman tidak ditemukan" fase={0} />} />
    </Routes>
  );
}
