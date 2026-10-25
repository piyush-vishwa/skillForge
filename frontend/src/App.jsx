import { Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import PublicOnlyRoute from './components/layout/PublicOnlyRoute.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import AchievementsPage from './pages/AchievementsPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import GoalsPage from './pages/GoalsPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import NotesPage from './pages/NotesPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ProgressPage from './pages/ProgressPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

const toastOptions = {
  duration: 4000,
  style: {
    background: '#111a2e',
    color: '#e2e8f0',
    border: '1px solid #1e2a47',
    borderRadius: '12px',
    fontSize: '14px',
  },
  success: { iconTheme: { primary: '#22c55e', secondary: '#0b1120' } },
  error: { duration: 5000, iconTheme: { primary: '#ef4444', secondary: '#0b1120' } },
};

export default function App() {
  return (
    <>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />

        {/* Login and Register: signed-in users are redirected away. */}
        <Route element={<PublicOnlyRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
        </Route>

        {/* Private: signed-out visitors are redirected to /login. */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/goals" element={<GoalsPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <Toaster position="top-right" toastOptions={toastOptions} />
    </>
  );
}