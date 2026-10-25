import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  Settings,
  StickyNote,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';

// Sidebar navigation. `to` values match the routes registered in App.jsx.
export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/notes', label: 'Notes', icon: StickyNote },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const QUOTES = [
  'Small steps every day lead to big results.',
  'Consistency beats intensity.',
  'One focused hour today is worth more than a plan for tomorrow.',
  'You do not have to be great to start, but you have to start to be great.',
  'Progress, not perfection.',
  'The best time to learn something new is right now.',
  'Show up, do the work, repeat.',
];

export const GOAL_TYPE_OPTIONS = [
  { value: 'one_time', label: 'One-time' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
];

export const GOAL_TYPE_LABELS = { one_time: 'One-time', daily: 'Daily', weekly: 'Weekly' };

export const TARGET_TYPE_OPTIONS = [
  { value: 'hours', label: 'Study hours (tracked automatically)' },
  { value: 'quantity', label: 'Quantity (chapters, problems...)' },
];

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const PRIORITY_STYLES = {
  low: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  medium: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  high: 'bg-orange-500/15 text-orange-300 ring-orange-500/30',
};

export const GOAL_STATUS_STYLES = {
  active: 'bg-accent-500/15 text-accent-300 ring-accent-500/30',
  completed: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  archived: 'bg-slate-500/15 text-slate-400 ring-slate-500/30',
};

export const TOPIC_STATUS_LABELS = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

export const TOPIC_COLORS = [
  '#8b5cf6',
  '#3b82f6',
  '#22c55e',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#ef4444',
  '#a3e635',
];

export const ACCENT_OPTIONS = [
  { value: 'violet', label: 'Violet', swatch: '#8b5cf6' },
  { value: 'blue', label: 'Blue', swatch: '#3b82f6' },
  { value: 'emerald', label: 'Emerald', swatch: '#10b981' },
  { value: 'orange', label: 'Orange', swatch: '#f97316' },
];

// Full class names are written out so Tailwind can detect them.
export const BADGE_COLOR_STYLES = {
  violet: {
    icon: 'bg-violet-500/15 text-violet-300 ring-violet-500/30',
    glow: 'shadow-[0_0_24px_-6px_rgba(139,92,246,0.6)]',
    bar: 'bg-violet-500',
  },
  green: {
    icon: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
    glow: 'shadow-[0_0_24px_-6px_rgba(16,185,129,0.6)]',
    bar: 'bg-emerald-500',
  },
  orange: {
    icon: 'bg-orange-500/15 text-orange-300 ring-orange-500/30',
    glow: 'shadow-[0_0_24px_-6px_rgba(249,115,22,0.6)]',
    bar: 'bg-orange-500',
  },
  blue: {
    icon: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
    glow: 'shadow-[0_0_24px_-6px_rgba(59,130,246,0.6)]',
    bar: 'bg-sky-500',
  },
};

// Chart colors (hex, because Recharts needs real color values).
export const CHART_COLORS = {
  primary: '#8b5cf6',
  green: '#22c55e',
  orange: '#f59e0b',
  blue: '#3b82f6',
  grid: '#1e2a47',
  axis: '#64748b',
};

// Common IANA timezones for the Settings page. The user's browser timezone is
// added to the list at runtime if it is missing.
export const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Karachi',
  'Asia/Dhaka',
  'Asia/Bangkok',
  'Asia/Singapore',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Australia/Sydney',
  'Pacific/Auckland',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Moscow',
  'Africa/Cairo',
  'Africa/Lagos',
  'Africa/Johannesburg',
  'America/Sao_Paulo',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'UTC',
];