import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { formatHours } from '../../utils/formatters.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import ErrorState from '../ui/ErrorState.jsx';
import ProgressBar from '../ui/ProgressBar.jsx';
import Skeleton from '../ui/Skeleton.jsx';

// Recent Topics card. `topics` is the response of GET /api/dashboard/recent-topics.
// Topics are created and managed on the Progress page.
export default function RecentTopicsCard({ topics, loading = false, error = null, onRetry }) {
  return (
    <Card
      title="Recent Topics"
      icon={BookOpen}
      action={
        <Link to="/progress" className="text-xs font-medium text-accent-300 hover:underline">
          View all
        </Link>
      }
    >
      {loading && !topics && (
        <div className="space-y-4" role="status" aria-label="Loading topics">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-2 w-full" />
            </div>
          ))}
        </div>
      )}

      {error && !topics && <ErrorState compact message={error} onRetry={onRetry} />}

      {topics && topics.length === 0 && (
        <EmptyState
          compact
          icon={BookOpen}
          title="No topics yet"
          description="Add the subjects you are learning, then track your progress on each one."
          action={
            <Button to="/progress" size="sm" variant="secondary">
              Add a topic
            </Button>
          }
        />
      )}

      {topics && topics.length > 0 && (
        <ul className="space-y-1">
          {topics.map((topic) => (
            <li key={topic.id}>
              <Link
                to={`/progress?focus=${topic.id}`}
                className="block rounded-xl px-3 py-2.5 transition hover:bg-navy-700/50"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: topic.color }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{topic.name}</p>
                      <p className="truncate text-xs text-slate-400">
                        {topic.category || 'General'} ·{' '}
                        {topic.studyHours > 0 ? `${formatHours(topic.studyHours)} studied` : 'Not studied yet'}
                      </p>
                    </div>
                  </div>
                  {topic.status === 'completed' ? (
                    <Badge tone="success" icon={CheckCircle2}>
                      Done
                    </Badge>
                  ) : (
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-200">
                      {topic.progress}%
                    </span>
                  )}
                </div>
                <ProgressBar
                  value={topic.progress}
                  color={topic.status === 'completed' ? 'green' : 'accent'}
                  size="sm"
                  label={`${topic.name} progress`}
                  className="mt-2 [&>div:first-child]:sr-only"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}