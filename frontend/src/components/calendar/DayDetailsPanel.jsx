import { Link } from 'react-router-dom';
import { CalendarDays, CheckCircle2, Clock, StickyNote, Target } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { PRIORITY_STYLES } from '../../utils/constants.js';
import { formatLongDate, formatTime } from '../../utils/dates.js';
import { formatDuration, formatHours, pluralize, truncate } from '../../utils/formatters.js';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import ErrorState from '../ui/ErrorState.jsx';
import Skeleton from '../ui/Skeleton.jsx';

function Section({ icon: Icon, title, count, children }) {
  return (
    <section className="border-t border-line pt-4">
      <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-white">
        <Icon size={15} className="text-accent-300" aria-hidden="true" />
        {title}
        {count > 0 && <span className="text-xs font-normal text-slate-500">({count})</span>}
      </h3>
      {children}
    </section>
  );
}

function GoalRow({ goal }) {
  return (
    <li>
      <Link
        to={`/goals?focus=${goal.id}`}
        className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition hover:bg-navy-700/50"
      >
        <span className="min-w-0">
          <span className="block truncate text-sm text-slate-200">{goal.title}</span>
          {goal.topic?.name && <span className="block truncate text-xs text-slate-500">{goal.topic.name}</span>}
        </span>
        {goal.status === 'completed' ? (
          <Badge tone="success" icon={CheckCircle2}>Completed</Badge>
        ) : (
          <Badge styles={PRIORITY_STYLES[goal.priority]}>{goal.priority}</Badge>
        )}
      </Link>
    </li>
  );
}

// Details for one calendar day. `data` is the response of GET /api/calendar/day.
export default function DayDetailsPanel({ dateKey, data, loading = false, error = null, onRetry }) {
  const { user } = useAuth();
  const title = dateKey ? formatLongDate(dateKey) : 'Select a day';

  let body;

  if (!dateKey) {
    body = (
      <EmptyState compact icon={CalendarDays} title="Pick a day" description="Select a date to see what you studied and planned." />
    );
  } else if (loading && !data) {
    body = (
      <div className="space-y-4" role="status" aria-label="Loading day details">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  } else if (error && !data) {
    body = <ErrorState compact message={error} onRetry={onRetry} />;
  } else if (data) {
    const nothing =
      data.sessions.length === 0 &&
      data.goalsDue.length === 0 &&
      data.goalsCompleted.length === 0 &&
      data.notes.length === 0;

    body = (
      <div className={`space-y-4 transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {data.isFuture ? (
          <p className="text-sm text-slate-400">This day has not happened yet.</p>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-2xl font-bold tabular-nums text-white">{formatHours(data.totalHours)}</p>
              <p className="text-xs text-slate-400">{pluralize(data.sessions.length, 'session')}</p>
            </div>
            {data.qualifying ? (
              <Badge tone="success" icon={CheckCircle2}>Counts for streak</Badge>
            ) : data.totalSeconds > 0 ? (
              <Badge tone="warning">Under 10 minutes</Badge>
            ) : (
              <Badge tone="neutral">No study</Badge>
            )}
          </div>
        )}

        {nothing && (
          <p className="border-t border-line pt-4 text-sm text-slate-400">
            {data.isFuture ? 'Nothing planned for this day.' : 'No activity recorded on this day.'}
          </p>
        )}

        {data.sessions.length > 0 && (
          <Section icon={Clock} title="Study sessions" count={data.sessions.length}>
            <ul className="space-y-2">
              {data.sessions.map((session) => (
                <li key={session.id} className="rounded-xl border border-line bg-navy-900/50 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex min-w-0 items-center gap-2 text-sm text-slate-200">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: session.topic?.color || '#64748b' }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{session.topic?.name || 'Deleted topic'}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-white">
                      {formatDuration(session.durationSeconds)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {session.source === 'timer'
                      ? `Timer · started ${formatTime(session.startedAt, user?.timezone)}`
                      : 'Logged manually'}
                  </p>
                  {session.notes && <p className="mt-1 text-xs text-slate-400">{truncate(session.notes, 100)}</p>}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {data.goalsDue.length > 0 && (
          <Section icon={Target} title="Goals due" count={data.goalsDue.length}>
            <ul className="space-y-0.5">{data.goalsDue.map((goal) => <GoalRow key={goal.id} goal={goal} />)}</ul>
          </Section>
        )}

        {data.goalsCompleted.length > 0 && (
          <Section icon={CheckCircle2} title="Goals completed" count={data.goalsCompleted.length}>
            <ul className="space-y-0.5">{data.goalsCompleted.map((goal) => <GoalRow key={goal.id} goal={goal} />)}</ul>
          </Section>
        )}

        {data.notes.length > 0 && (
          <Section icon={StickyNote} title="Notes written" count={data.notes.length}>
            <ul className="space-y-0.5">
              {data.notes.map((note) => (
                <li key={note.id}>
                  <Link
                    to={`/notes?focus=${note.id}`}
                    className="block rounded-lg px-2 py-1.5 text-sm text-slate-200 transition hover:bg-navy-700/50"
                  >
                    <span className="block truncate">{note.title}</span>
                    {note.topic?.name && <span className="block truncate text-xs text-slate-500">{note.topic.name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    );
  }

  return (
    <Card title={title} icon={CalendarDays}>
      {body}
    </Card>
  );
}