import { CheckCircle2, Target } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { buildMonthGrid, formatLongDate, isSameMonth, todayKey } from '../../utils/dates.js';
import { formatHours } from '../../utils/formatters.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const describeDay = (key, data, isFuture) => {
  const parts = [formatLongDate(key)];
  if (isFuture) parts.push('upcoming');
  else if (data && data.hours > 0) parts.push(`${formatHours(data.hours)} studied`);
  else if (data) parts.push('no study');
  if (data?.goalsDue?.length) parts.push(`${data.goalsDue.length} goal${data.goalsDue.length === 1 ? '' : 's'} due`);
  if (data?.goalsCompleted?.length) {
    parts.push(`${data.goalsCompleted.length} goal${data.goalsCompleted.length === 1 ? '' : 's'} completed`);
  }
  return parts.join(', ');
};

// Month calendar, Monday first, always 6 rows (42 days).
//   monthKey     first day of the month shown ("YYYY-MM-01")
//   days         `days` array from GET /api/calendar for the visible range
//   selectedKey  highlighted date key
//   onSelect(key)
// A day with a darker tint reached the qualifying 10 minutes. Days without
// loaded data show no hours, which is different from "0h studied".
export default function CalendarGrid({ monthKey, days = [], selectedKey, onSelect, loading = false }) {
  const { user } = useAuth();
  const today = todayKey(user?.timezone);
  const byKey = new Map(days.map((day) => [day.dateKey, day]));
  const grid = buildMonthGrid(monthKey);

  return (
    <div aria-busy={loading || undefined} className={loading ? 'opacity-70 transition-opacity' : 'transition-opacity'}>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="grid" aria-label="Study calendar">
        {WEEKDAYS.map((label) => (
          <div
            key={label}
            role="columnheader"
            className="pb-1 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500"
          >
            {label}
          </div>
        ))}

        {grid.map((key) => {
          const data = byKey.get(key);
          const inMonth = isSameMonth(key, monthKey);
          const isToday = key === today;
          const isFuture = key > today;
          const isSelected = key === selectedKey;
          const hours = !isFuture && data ? data.hours : null;
          const hasDue = Boolean(data?.goalsDue?.length);
          const hasDone = Boolean(data?.goalsCompleted?.length);

          let tint = 'border-line bg-navy-900/50 hover:border-accent-500/40';
          if (data?.qualifying) tint = 'border-accent-500/40 bg-accent-500/20 hover:border-accent-400';
          else if (hours > 0) tint = 'border-accent-500/20 bg-accent-500/10 hover:border-accent-500/50';

          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              onClick={() => onSelect?.(key)}
              aria-label={describeDay(key, data, isFuture)}
              aria-selected={isSelected}
              aria-current={isToday ? 'date' : undefined}
              className={`relative flex aspect-square min-h-[3.25rem] flex-col items-center justify-between rounded-xl border p-1.5 text-center transition sm:min-h-[4.5rem] sm:items-start sm:p-2 ${tint} ${
                inMonth ? '' : 'opacity-40'
              } ${isSelected ? 'ring-2 ring-accent-400' : ''}`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                  isToday ? 'bg-accent-500 text-white' : 'text-slate-200'
                }`}
              >
                {Number(key.slice(8))}
              </span>

              <span className="hidden w-full text-[11px] font-medium tabular-nums text-accent-300 sm:block">
                {hours > 0 ? formatHours(hours) : ''}
              </span>

              <span className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5" aria-hidden="true">
                {hasDue && <Target size={11} className="text-orange-300" />}
                {hasDone && <CheckCircle2 size={11} className="text-emerald-300" />}
              </span>
            </button>
          );
        })}
      </div>

      <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400" aria-label="Legend">
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-accent-500/40 bg-accent-500/20" aria-hidden="true" />
          10+ minutes (counts for streak)
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-accent-500/20 bg-accent-500/10" aria-hidden="true" />
          Some study
        </li>
        <li className="flex items-center gap-1.5">
          <Target size={12} className="text-orange-300" aria-hidden="true" />
          Goal due
        </li>
        <li className="flex items-center gap-1.5">
          <CheckCircle2 size={12} className="text-emerald-300" aria-hidden="true" />
          Goal completed
        </li>
      </ul>
    </div>
  );
}