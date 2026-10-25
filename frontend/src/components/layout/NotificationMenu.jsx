import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bell, BellOff, CheckCheck, Flame, Target, TrendingUp, Trophy, X } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import * as notificationService from '../../services/notificationService.js';
import { timeAgo } from '../../utils/dates.js';
import { getErrorMessage } from '../../utils/formatters.js';
import EmptyState from '../ui/EmptyState.jsx';
import ErrorState from '../ui/ErrorState.jsx';
import Skeleton from '../ui/Skeleton.jsx';

const TYPE_ICONS = {
  achievement: Trophy,
  level_up: TrendingUp,
  streak: Flame,
  goal: Target,
  system: Bell,
};

const TYPE_STYLES = {
  achievement: 'bg-violet-500/15 text-violet-300',
  level_up: 'bg-emerald-500/15 text-emerald-300',
  streak: 'bg-orange-500/15 text-orange-300',
  goal: 'bg-sky-500/15 text-sky-300',
  system: 'bg-slate-500/15 text-slate-300',
};

const POLL_MS = 60000;

// Bell with an unread badge. Notifications are created by the backend when you
// level up, hit a streak milestone or unlock an achievement. The list refreshes
// when opened, when the tab becomes visible again, and once a minute.
export default function NotificationMenu() {
  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const [open, setOpen] = useState(false);

  const { data, setData, loading, error, reload } = useFetch(
    () => notificationService.listNotifications({ limit: 15 }),
    []
  );

  const items = data?.items || [];
  const unreadCount = data?.meta?.unreadCount || 0;
  const enabled = data?.meta?.enabled !== false;

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') reload({ silent: true });
    };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [reload]);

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

  const toggle = () => {
    if (!open) reload({ silent: true });
    setOpen((value) => !value);
  };

  const patchLocal = (updater) => setData((previous) => (previous ? updater(previous) : previous));

  const handleOpenItem = async (item) => {
    setOpen(false);

    if (!item.read) {
      patchLocal((previous) => ({
        ...previous,
        items: previous.items.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)),
        meta: { ...previous.meta, unreadCount: Math.max(0, (previous.meta?.unreadCount || 0) - 1) },
      }));
      try {
        await notificationService.markRead(item.id);
      } catch {
        reload({ silent: true });
      }
    }

    if (item.link) navigate(item.link);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      patchLocal((previous) => ({
        ...previous,
        items: previous.items.map((entry) => ({ ...entry, read: true })),
        meta: { ...previous.meta, unreadCount: 0 },
      }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (item) => {
    try {
      await notificationService.deleteNotification(item.id);
      patchLocal((previous) => ({
        ...previous,
        items: previous.items.filter((entry) => entry.id !== item.id),
        meta: {
          ...previous.meta,
          unreadCount: Math.max(0, (previous.meta?.unreadCount || 0) - (item.read ? 0 : 1)),
        },
      }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 transition hover:bg-navy-700 hover:text-white"
      >
        <Bell size={19} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-navy-950">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="card fixed inset-x-3 top-[4.25rem] z-40 max-h-[70vh] animate-pop-in overflow-hidden bg-navy-800 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="text-sm font-semibold text-white">
              Notifications
              {unreadCount > 0 && (
                <span className="ml-2 rounded-full bg-accent-500/15 px-2 py-0.5 text-xs font-medium text-accent-300">
                  {unreadCount} new
                </span>
              )}
            </h2>
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-accent-300 transition hover:bg-navy-700 disabled:cursor-not-allowed disabled:text-slate-600 disabled:hover:bg-transparent"
            >
              <CheckCheck size={14} aria-hidden="true" />
              Mark all read
            </button>
          </div>

          <div className="max-h-[calc(70vh-3.25rem)] overflow-y-auto">
            {loading && !data && (
              <div className="space-y-3 p-4" role="status" aria-label="Loading notifications">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="flex gap-3">
                    <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-2/3" />
                      <Skeleton className="h-3 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {error && !data && <ErrorState compact message={error} onRetry={() => reload()} />}

            {data && !enabled && (
              <EmptyState
                compact
                icon={BellOff}
                title="Notifications are off"
                description="Turn them back on in Settings to see achievements, level-ups and streaks here."
                action={
                  <Link
                    to="/settings"
                    onClick={() => setOpen(false)}
                    className="text-xs font-medium text-accent-300 hover:underline"
                  >
                    Open Settings
                  </Link>
                }
              />
            )}

            {data && enabled && items.length === 0 && (
              <EmptyState
                compact
                icon={Bell}
                title="You're all caught up"
                description="Achievements, level-ups and streak milestones will appear here."
              />
            )}

            {data && enabled && items.length > 0 && (
              <ul className="divide-y divide-line">
                {items.map((item) => {
                  const Icon = TYPE_ICONS[item.type] || Bell;
                  return (
                    <li key={item.id} className="group flex items-start gap-1 pr-2">
                      <button
                        type="button"
                        onClick={() => handleOpenItem(item)}
                        className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left transition hover:bg-navy-700/50"
                      >
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            TYPE_STYLES[item.type] || TYPE_STYLES.system
                          }`}
                        >
                          <Icon size={17} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span
                              className={`truncate text-sm ${
                                item.read ? 'font-medium text-slate-300' : 'font-semibold text-white'
                              }`}
                            >
                              {item.title}
                            </span>
                            {!item.read && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-accent-400" aria-label="Unread" />
                            )}
                          </span>
                          {item.message && (
                            <span className="mt-0.5 line-clamp-2 block text-xs text-slate-400">{item.message}</span>
                          )}
                          <span className="mt-1 block text-[11px] text-slate-500">{timeAgo(item.createdAt)}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete notification: ${item.title}`}
                        className="mt-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-navy-700 hover:text-white focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}