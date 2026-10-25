import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Lock,
  NotebookPen,
  Rocket,
  Sunrise,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { BADGE_COLOR_STYLES } from '../../utils/constants.js';
import { formatDate } from '../../utils/dates.js';
import ProgressBar from '../ui/ProgressBar.jsx';

// Icon names come from backend/seed/achievementDefinitions.js. Unknown names
// fall back to Award.
const ICONS = {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  NotebookPen,
  Rocket,
  Sunrise,
  Target,
  Trophy,
  Zap,
};

const BAR_COLORS = { violet: 'accent', green: 'green', orange: 'orange', blue: 'blue' };

// <AchievementBadge achievement={item} />            full card (Achievements page)
// <AchievementBadge achievement={item} compact />    smaller card (dashboard)
// `achievement` is an item from GET /api/achievements:
//   { title, description, icon, color, unlocked, unlockedAt, progress: { current, target, percent } }
// Unlocked and locked states come only from the backend.
export default function AchievementBadge({ achievement, compact = false }) {
  const { user } = useAuth();
  const Icon = ICONS[achievement.icon] || Award;
  const styles = BADGE_COLOR_STYLES[achievement.color] || BADGE_COLOR_STYLES.violet;
  const { unlocked, progress } = achievement;

  return (
    <article
      className={`relative flex h-full flex-col rounded-xl border bg-navy-900/60 ${
        compact ? 'p-3' : 'p-4'
      } ${unlocked ? 'border-line' : 'border-line/70'}`}
      aria-label={`${achievement.title}, ${unlocked ? 'unlocked' : 'locked'}`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`relative flex shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
            compact ? 'h-10 w-10' : 'h-12 w-12'
          } ${
            unlocked
              ? `${styles.icon} ${styles.glow}`
              : 'bg-navy-700 text-slate-500 ring-slate-600/40'
          }`}
        >
          <Icon size={compact ? 19 : 22} aria-hidden="true" />
          {!unlocked && (
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-navy-600 text-slate-300 ring-2 ring-navy-900">
              <Lock size={9} aria-hidden="true" />
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <h3 className={`truncate font-semibold ${unlocked ? 'text-white' : 'text-slate-300'} ${compact ? 'text-sm' : 'text-base'}`}>
            {achievement.title}
          </h3>
          <p className={`mt-0.5 text-slate-400 ${compact ? 'line-clamp-2 text-xs' : 'text-sm'}`}>
            {achievement.description}
          </p>
        </div>
      </div>

      <div className={compact ? 'mt-3' : 'mt-4'}>
        {unlocked ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
            <CheckCircle2 size={13} aria-hidden="true" />
            Unlocked {formatDate(achievement.unlockedAt, user?.timezone)}
          </p>
        ) : (
          <ProgressBar
            value={progress?.percent || 0}
            size="sm"
            color={BAR_COLORS[achievement.color] || 'accent'}
            valueLabel={`${progress?.current ?? 0} / ${progress?.target ?? 0}`}
            label={compact ? undefined : 'Progress'}
          />
        )}
      </div>
    </article>
  );
}