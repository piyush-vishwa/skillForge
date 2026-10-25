import { History, Trash2 } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { formatDateKey, formatTime } from '../../utils/dates.js';
import { formatDuration, truncate } from '../../utils/formatters.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import EmptyState from '../ui/EmptyState.jsx';

// Study history. `sessions` is the `items` array from GET /api/sessions.
//   onDelete(session)   the page asks for confirmation, then deletes
//   busyId              id of the session being deleted (disables its button)
// Deleting a session shrinks study totals and streaks. XP already earned stays.
export default function SessionHistoryTable({
  sessions = [],
  onDelete,
  busyId = null,
  emptyMessage = 'Start the timer or log study time, and your sessions will appear here.',
}) {
  const { user } = useAuth();

  if (sessions.length === 0) {
    return <EmptyState icon={History} title="No study sessions yet" description={emptyMessage} />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">Study session history</caption>
        <thead>
          <tr className="border-b border-line text-xs uppercase tracking-wider text-slate-500">
            <th scope="col" className="px-5 py-3 font-medium">Date</th>
            <th scope="col" className="px-3 py-3 font-medium">Topic</th>
            <th scope="col" className="px-3 py-3 font-medium">Duration</th>
            <th scope="col" className="px-3 py-3 font-medium">Source</th>
            <th scope="col" className="px-3 py-3 font-medium">XP</th>
            <th scope="col" className="px-3 py-3 font-medium">Notes</th>
            <th scope="col" className="px-5 py-3 text-right font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {sessions.map((session) => (
            <tr key={session.id} className="transition hover:bg-navy-700/30">
              <td className="whitespace-nowrap px-5 py-3 text-slate-200">
                {formatDateKey(session.dateKey, { day: 'numeric', month: 'short', year: 'numeric' })}
                {session.source === 'timer' && (
                  <span className="block text-xs text-slate-500">
                    {formatTime(session.startedAt, user?.timezone)}
                  </span>
                )}
              </td>
              <td className="px-3 py-3">
                <span className="inline-flex items-center gap-2 text-slate-200">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: session.topic?.color || '#64748b' }}
                    aria-hidden="true"
                  />
                  <span className="max-w-[10rem] truncate">{session.topic?.name || 'Deleted topic'}</span>
                </span>
              </td>
              <td className="whitespace-nowrap px-3 py-3 font-medium tabular-nums text-white">
                {formatDuration(session.durationSeconds)}
              </td>
              <td className="px-3 py-3">
                <Badge tone={session.source === 'timer' ? 'accent' : 'neutral'}>
                  {session.source === 'timer' ? 'Timer' : 'Manual'}
                </Badge>
              </td>
              <td className="whitespace-nowrap px-3 py-3 tabular-nums text-slate-300">
                {session.xpAwarded > 0 ? `+${session.xpAwarded}` : '-'}
              </td>
              <td className="max-w-[14rem] px-3 py-3 text-slate-400">
                {session.notes ? truncate(session.notes, 60) : '-'}
              </td>
              <td className="px-5 py-3 text-right">
                <Button
                  size="sm"
                  variant="ghost"
                  iconOnly
                  icon={Trash2}
                  onClick={() => onDelete?.(session)}
                  disabled={busyId === session.id}
                  aria-label={`Delete session on ${formatDateKey(session.dateKey)}`}
                  className="hover:text-red-300"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}