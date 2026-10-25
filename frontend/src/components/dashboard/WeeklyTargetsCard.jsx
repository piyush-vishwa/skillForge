import { Link } from 'react-router-dom';
import { CheckCircle2, Target } from 'lucide-react';
import { formatHours } from '../../utils/formatters.js';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import ErrorState from '../ui/ErrorState.jsx';
import ProgressBar from '../ui/ProgressBar.jsx';
import Skeleton from '../ui/Skeleton.jsx';

const BAR_COLORS = ['accent', 'green', 'orange', 'blue'];

// Weekly Targets card. `data` is the response of GET /api/dashboard/weekly-targets:
//   { targets: [goals with progress], week: { hours, targetHours, percent, isTargetMet } }
// Every number comes from logged study sessions. Targets are created, edited,
// completed and deleted on the Goals page.
export default function WeeklyTargetsCard({ data, loading = false, error = null, onRetry }) {
  const targets = data?.targets || [];
  const week = data?.week;

  return (
    <Card
      title="Weekly Targets"
      icon={Target}
      action={
        <Link to="/goals" className="text-xs font-medium text-accent-300 hover:underline">
          Manage
        </Link>
      }
    >
      {loading && !data && (
        <div className="space-y-5" role="status" aria-label="Loading weekly targets">
          {[0, 1, 2].map((index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-2 w-full" />
            </div>
          ))}
        </div>
      )}

      {error && !data && <ErrorState compact message={error} onRetry={onRetry} />}

      {data && (
        <div className="space-y-5">
          {week && (
            <div>
              <ProgressBar
                value={week.percent}
                color="green"
                label="Weekly study goal"
                valueLabel={`${formatHours(week.hours)} / ${formatHours(week.targetHours)}`}
              />
              <p className="mt-1.5 text-[11px] text-slate-500">
                All study this week.{' '}
                <Link to="/settings" className="text-accent-300 hover:underline">
                  Change goal
                </Link>
              </p>
            </div>
          )}

          {targets.length === 0 ? (
            <EmptyState
              compact
              icon={Target}
              title="No weekly targets yet"
              description="Create a weekly goal for a topic, like 8 hours of React.js."
              action={
                <Button to="/goals" size="sm" variant="secondary">
                  Create a target
                </Button>
              }
            />
          ) : (
            <ul className="space-y-4 border-t border-line pt-4">
              {targets.map((goal, index) => {
                const progress = goal.progress;
                return (
                  <li key={goal.id}>
                    <Link
                      to={`/goals?focus=${goal.id}`}
                      className="mb-1.5 flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
                    >
                      {progress?.isTargetMet && (
                        <CheckCircle2 size={13} className="shrink-0 text-emerald-400" aria-label="Target reached" />
                      )}
                      <span className="truncate">
                        {goal.topic?.name ? `${goal.topic.name} · ` : ''}
                        {goal.title}
                      </span>
                    </Link>
                    <ProgressBar
                      value={progress?.percent || 0}
                      color={progress?.isTargetMet ? 'green' : BAR_COLORS[index % BAR_COLORS.length]}
                      label={goal.title}
                      valueLabel={`${formatHours(progress?.current || 0)} / ${formatHours(progress?.target || 0)}`}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}