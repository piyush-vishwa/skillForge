import { Link } from 'react-router-dom';
import { Trophy } from 'lucide-react';
import AchievementBadge from '../achievements/AchievementBadge.jsx';
import Card from '../ui/Card.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import ErrorState from '../ui/ErrorState.jsx';
import Skeleton from '../ui/Skeleton.jsx';

const MAX_SHOWN = 4;

// Newest unlocked badges first, then the locked ones closest to being earned.
const pickBadges = (items) => {
  const unlocked = items
    .filter((item) => item.unlocked)
    .sort((a, b) => new Date(b.unlockedAt) - new Date(a.unlockedAt));
  const locked = items
    .filter((item) => !item.unlocked)
    .sort((a, b) => b.progress.percent - a.progress.percent);
  return [...unlocked, ...locked].slice(0, MAX_SHOWN);
};

// Achievements card. `achievements` is the `items` array from
// GET /api/achievements, and `meta` is its `meta` ({ unlocked, total }).
// Unlocked or locked status always comes from the backend.
export default function AchievementsCard({
  achievements,
  meta,
  loading = false,
  error = null,
  onRetry,
}) {
  const shown = achievements ? pickBadges(achievements) : [];

  return (
    <Card
      title="Achievements"
      subtitle={meta ? `${meta.unlocked} of ${meta.total} unlocked` : undefined}
      icon={Trophy}
      action={
        <Link to="/achievements" className="text-xs font-medium text-accent-300 hover:underline">
          View all
        </Link>
      }
    >
      {loading && !achievements && (
        <div className="grid gap-3 sm:grid-cols-2" role="status" aria-label="Loading achievements">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
      )}

      {error && !achievements && <ErrorState compact message={error} onRetry={onRetry} />}

      {achievements && achievements.length === 0 && (
        <EmptyState
          compact
          icon={Trophy}
          title="No badges available yet"
          description="If you run this app yourself, create them with npm run seed:achievements in the backend folder."
        />
      )}

      {achievements && achievements.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {shown.map((achievement) => (
            <AchievementBadge key={achievement.id} achievement={achievement} compact />
          ))}
        </div>
      )}
    </Card>
  );
}