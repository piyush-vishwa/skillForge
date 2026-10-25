import { useMemo } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Quote, X } from 'lucide-react';
import logo from '../../assets/logo.svg';
import useAuth from '../../hooks/useAuth.js';
import useUI from '../../hooks/useUI.js';
import { NAV_ITEMS, QUOTES } from '../../utils/constants.js';
import { formatNumber } from '../../utils/formatters.js';
import ProgressBar from '../ui/ProgressBar.jsx';

function Brand({ collapsed, onNavigate }) {
  return (
    <Link
      to="/dashboard"
      onClick={onNavigate}
      className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}
      aria-label="SkillForge dashboard"
    >
      <img src={logo} alt="" className="h-9 w-9 shrink-0" />
      {!collapsed && <span className="text-lg font-bold tracking-tight text-white">SkillForge</span>}
    </Link>
  );
}

function NavItem({ item, collapsed, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        [
          'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-200',
          collapsed ? 'justify-center' : '',
          isActive
            ? 'bg-gradient-to-r from-accent-600/25 to-accent-500/5 text-white ring-1 ring-inset ring-accent-500/30'
            : 'text-slate-400 hover:bg-navy-700/70 hover:text-white',
        ]
          .filter(Boolean)
          .join(' ')
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={18}
            className={`shrink-0 transition ${isActive ? 'text-accent-300' : 'text-slate-500 group-hover:text-slate-300'}`}
            aria-hidden="true"
          />
          <span className={collapsed ? 'sr-only' : ''}>{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

function LevelCard({ level, collapsed }) {
  if (!level) return null;

  if (collapsed) {
    return (
      <div
        className="flex flex-col items-center gap-2"
        title={`Level ${level.level} - ${formatNumber(level.totalXp)} XP`}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent-600 to-accent-400 text-sm font-bold text-white shadow-glow">
          {level.level}
        </span>
        <ProgressBar value={level.percent} size="sm" className="w-10" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-navy-800/70 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent-600 to-accent-400 text-sm font-bold text-white">
            {level.level}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">Level {level.level}</p>
            <p className="truncate text-xs text-slate-400">{level.title}</p>
          </div>
        </div>
        <span className="text-xs font-semibold tabular-nums text-accent-300">{level.percent}%</span>
      </div>
      <ProgressBar value={level.percent} size="sm" className="mt-3" label="XP to next level" />
      <p className="mt-2 text-xs tabular-nums text-slate-400">
        {formatNumber(level.totalXp)} / {formatNumber(level.nextLevelXp)} XP
      </p>
    </div>
  );
}

function SidebarContent({ collapsed, onNavigate, onClose }) {
  const { user } = useAuth();
  const showQuote = user?.preferences?.showQuote !== false;

  // The quote changes once per day.
  const quote = useMemo(() => QUOTES[Math.floor(Date.now() / 86400000) % QUOTES.length], []);

  return (
    <div className="flex h-full flex-col">
      <div
        className={`flex h-16 shrink-0 items-center border-b border-line ${
          collapsed ? 'justify-center px-2' : 'justify-between px-5'
        }`}
      >
        <Brand collapsed={collapsed} onNavigate={onNavigate} />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-navy-700 hover:text-white"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => (
          <NavItem key={item.to} item={item} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
      </nav>

      <div className="shrink-0 space-y-3 border-t border-line p-3">
        <LevelCard level={user?.level} collapsed={collapsed} />

        {!collapsed && showQuote && (
          <figure className="rounded-xl border border-accent-500/20 bg-gradient-to-br from-accent-500/10 to-transparent p-3">
            <Quote size={14} className="text-accent-300" aria-hidden="true" />
            <blockquote className="mt-1.5 text-xs leading-relaxed text-slate-300">{quote}</blockquote>
          </figure>
        )}
      </div>
    </div>
  );
}

export default function Sidebar() {
  const { sidebarCollapsed, mobileOpen, closeMobile } = useUI();

  return (
    <>
      {/* Desktop: fixed sidebar, collapsible to icons only. */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden border-r border-line bg-navy-900/95 backdrop-blur transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <SidebarContent collapsed={sidebarCollapsed} />
      </aside>

      {/* Tablet and phone: slide-in drawer. Scroll lock and Escape are handled in UIContext. */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close navigation"
            onClick={closeMobile}
            className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm"
          />
          <aside className="relative h-full w-72 max-w-[85vw] animate-slide-in-left border-r border-line bg-navy-900 shadow-2xl">
            <SidebarContent collapsed={false} onNavigate={closeMobile} onClose={closeMobile} />
          </aside>
        </div>
      )}
    </>
  );
}