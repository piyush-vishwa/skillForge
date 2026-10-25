import { Check, Flame } from 'lucide-react';
import { STREAK_RULE_TEXT } from '../../utils/xp.js';
import { pluralize } from '../../utils/formatters.js';
import Card from '../ui/Card.jsx';
import ErrorState from '../ui/ErrorState.jsx';
import Skeleton from '../ui/Skeleton.jsx';

function getMessage(streak) {
  if (streak.current === 0) return 'Study for 10 minutes today to start a streak.';
  if (streak.studiedToday) return "You've studied today. Keep it going!";
  return 'Study today to keep your streak alive.';
}

function dayState(day) {
  if (day.active) return { label: 'studied', circle: 'bg-gradient-to-br from-accent-600 to-accent-400 text-white shadow-glow' };
  if (day.isFuture) return { label: 'upcoming', circle: 'border border-dashed border-line text-slate-600' };
  if (day.isToday) return { label: 'not studied yet', circle: 'border-2 border-accent-400 text-accent-300' };
  return { label: 'missed', circle: 'border border-line bg-navy-900 text-slate-600' };
}

// Study Streak card. `streak` is the response of GET /api/dashboard/streak.
// Streaks only change when study time is recorded, never when this card is viewed.
export default function StreakCard({ streak, loading = false, error = null, onRetry }) {
  return (
    <Card title="Study Streak" icon={Flame}>
      {loading && !streak && (
        <div className="space-y-4" role="status" aria-label="Loading streak">
          <Skeleton className="h-14 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      )}

      {error && !streak && <ErrorState compact message={error} onRetry={onRetry} />}

      {streak && (
        <>
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-300 ring-1 ring-inset ring-orange-500/30">
              <Flame size={28} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-3xl font-bold tabular-nums text-white">{pluralize(streak.current, 'day')}</p>
              <p className="text-xs text-slate-400">Current streak</p>
            </div>
          </div>

          <p className="mt-3 text-sm text-slate-300">{getMessage(streak)}</p>

          <ol className="mt-5 grid grid-cols-7 gap-1.5" aria-label="This week">
            {streak.week.map((day) => {
              const state = dayState(day);
              return (
                <li key={day.dateKey} className="flex flex-col items-center gap-1.5">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${state.circle}`}
                    aria-hidden="true"
                  >
                    {day.active ? <Check size={16} strokeWidth={3} /> : null}
                  </span>
                  <span className={`text-[11px] ${day.isToday ? 'font-semibold text-white' : 'text-slate-500'}`}>
                    {day.label}
                  </span>
                  <span className="sr-only">
                    {day.label}: {state.label}
                  </span>
                </li>
              );
            })}
          </ol>

          <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
            <div>
              <dt className="text-[11px] text-slate-500">This week</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                {streak.activeDaysThisWeek}/7
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Best streak</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                {pluralize(streak.best, 'day')}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Study days</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-white">{streak.totalActiveDays}</dd>
            </div>
          </dl>

          <p className="mt-4 text-[11px] leading-relaxed text-slate-500">{STREAK_RULE_TEXT}</p>
        </>
      )}
    </Card>
  );
}