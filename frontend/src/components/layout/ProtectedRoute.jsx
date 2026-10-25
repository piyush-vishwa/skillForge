import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import ErrorState from '../ui/ErrorState.jsx';
import FullScreenLoader from './FullScreenLoader.jsx';

// Blocks private pages for signed-out visitors. Use it as a layout route:
//   <Route element={<ProtectedRoute />}> ...private routes... </Route>
// The backend still checks the access token on every private API call, so this
// guard only decides what the interface shows.
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, initializing, bootError, retryBoot } = useAuth();
  const location = useLocation();

  if (initializing) return <FullScreenLoader />;

  if (!isAuthenticated) {
    // The server could not be reached while restoring the session. Offer a
    // retry instead of wrongly treating the user as signed out.
    if (bootError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-navy-950 px-4">
          <div className="card w-full max-w-md">
            <ErrorState title="Can't reach SkillForge" message={bootError} onRetry={retryBoot} />
          </div>
        </div>
      );
    }
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children || <Outlet />;
}