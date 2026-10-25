import { Compass } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import useAuth from '../hooks/useAuth.js';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy-950 bg-app-glow px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-500/10 text-accent-300 ring-1 ring-inset ring-accent-500/20">
        <Compass size={30} aria-hidden="true" />
      </span>
      <p className="gradient-text mt-6 text-6xl font-extrabold tracking-tight">404</p>
      <h1 className="mt-3 text-2xl font-bold text-white">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-400">
        The page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button to={isAuthenticated ? '/dashboard' : '/'}>
          {isAuthenticated ? 'Back to dashboard' : 'Back to home'}
        </Button>
        {!isAuthenticated && (
          <Button to="/login" variant="secondary">
            Log in
          </Button>
        )}
      </div>
    </div>
  );
}