import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChevronDown, LogOut, Settings, User } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { formatNumber, getInitials } from '../../utils/formatters.js';
import Spinner from '../ui/Spinner.jsx';

function Avatar({ name, size = 'h-9 w-9 text-sm' }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-600 to-accent-400 font-semibold text-white ${size}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

const menuItemClass =
  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-navy-700 hover:text-white';

export default function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!open) return undefined;

    const onMouseDown = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
    toast.success('Signed out');
    navigate('/login', { replace: true, state: null });
  };

  if (!user) return null;

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        className="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-navy-700"
      >
        <Avatar name={user.name} />
        <span className="hidden max-w-[8rem] truncate text-sm font-medium text-white md:block">{user.name}</span>
        <ChevronDown
          size={15}
          className={`hidden text-slate-400 transition md:block ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="card absolute right-0 top-full z-40 mt-2 w-64 animate-pop-in bg-navy-800 p-1.5"
        >
          <div className="flex items-center gap-3 px-3 py-3">
            <Avatar name={user.name} size="h-11 w-11 text-base" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-xs text-slate-400">{user.email}</p>
              {user.level && (
                <p className="mt-0.5 text-xs text-accent-300">
                  Level {user.level.level} · {formatNumber(user.level.totalXp)} XP
                </p>
              )}
            </div>
          </div>

          <div className="my-1 border-t border-line" />

          <Link to="/profile" role="menuitem" onClick={() => setOpen(false)} className={menuItemClass}>
            <User size={16} aria-hidden="true" />
            Profile
          </Link>
          <Link to="/settings" role="menuitem" onClick={() => setOpen(false)} className={menuItemClass}>
            <Settings size={16} aria-hidden="true" />
            Settings
          </Link>

          <div className="my-1 border-t border-line" />

          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            disabled={loggingOut}
            className={`${menuItemClass} text-red-300 hover:bg-red-500/10 hover:text-red-200 disabled:opacity-60`}
          >
            {loggingOut ? (
              <Spinner size={16} className="text-current" label="Signing out" />
            ) : (
              <LogOut size={16} aria-hidden="true" />
            )}
            Log out
          </button>
        </div>
      )}
    </div>
  );
}