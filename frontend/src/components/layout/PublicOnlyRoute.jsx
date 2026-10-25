import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import FullScreenLoader from './FullScreenLoader.jsx';

const AUTH_PATHS = ['/login', '/register'];

// For Login and Register: signed-in users are sent to the page they originally
// asked for (set by ProtectedRoute), or to the dashboard.
export default function PublicOnlyRoute({ children }) {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullScreenLoader />;

  if (isAuthenticated) {
    const from = location.state?.from;
    const target =
      from?.pathname && !AUTH_PATHS.includes(from.pathname)
        ? `${from.pathname}${from.search || ''}`
        : '/dashboard';
    return <Navigate to={target} replace />;
  }

  return children || <Outlet />;
}