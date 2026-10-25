import { Info, Lock, Trophy } from 'lucide-react';
import AchievementBadge from '../components/achievements/AchievementBadge.jsx';
import Card from '../components/ui/Card.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import useAuth from '../hooks/useAuth.js';
import useFetch from '../hooks/useFetch.js';
import * as achievementService from '../services/achievementService.js';
import { formatNumber } from '../utils/formatters.js';
import { XP_RULES_TEXT, notifyRewards } from '../utils/xp.js';

export default function AchievementsPage() {
  const { user, refreshUser } = useAuth();

  // Check real activity once, unlock anything earned, then list the badges.
  const achievements = useFetch(async () => {
    try {
      const { newAchievements } = await achievementService.evaluateAchievements();
      if (newAchievements?.length) {
        notifyRewards({ xpAwarded: 0, newAchievements });
        refreshUser();
      }
    } catch {
      // The list below is the source of truth even if this check fails.
    }
    return achievementService.listAchievements();
  }, []);

  const items = achievements.data?.items || [];
  const meta = achievements.data?.meta;

  const unlocked = items
    .filter((item) => item.unlocked)
    .sort((a, b) => new Date(b.unlockedAt) - new Date(a.unlockedAt));
  const locked = items
    .filter((item) => !item.unlocked)
    .sort((a, b) => b.progress.percent - a.progress.percent);

  const level = user?.level;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Achievements"
        description="Badges are unlocked by real study activity. Nothing is awarded automatically."
      />

      {achievements.loading && !achievements.data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading achievements">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Skeleton key={index} className="h-36" />
          ))}
        </div>
      )}

      {achievements.error && !achievements.data && (
        <div className="card">
          <ErrorState message={achievements.error} onRetry={() => achievements.reload()} />
        </div>
      )}

      {achievements.data && items.length === 0 && (
        <div className="card">
          <EmptyState
            icon={Trophy}
            title="No badges available yet"
            description="If you run this app yourself, create the badge definitions with npm run seed:achievements in the backend folder."
          />
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-8">
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Badges unlocked" icon={Trophy}>
              <p className="text-3xl font-bold tabular-nums text-white">
                {meta?.unlocked ?? unlocked.length}
                <span className="ml-1.5 text-base font-medium text-slate-400">/ {meta?.total ?? items.length}</span>
              </p>
              <ProgressBar
                className="mt-3"
                color="accent"
                value={items.length ? (unlocked.length / items.length) * 100 : 0}
                label="Collection"
              />
            </Card>

            {level && (
              <Card title={`Level ${level.level} · ${level.title}`} icon={Trophy}>
                <p className="text-3xl font-bold tabular-nums text-white">
                  {formatNumber(level.totalXp)}
                  <span className="ml-1.5 text-base font-medium text-slate-400">XP</span>
                </p>
                <ProgressBar
                  className="mt-3"
                  value={level.percent}
                  label="Progress to next level"
                  valueLabel={`${formatNumber(level.totalXp)} / ${formatNumber(level.nextLevelXp)} XP`}
                />
              </Card>
            )}
          </div>

          <section aria-labelledby="unlocked-heading">
            <h2 id="unlocked-heading" className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
              <Trophy size={18} className="text-accent-300" aria-hidden="true" />
              Unlocked
              <span className="text-sm font-normal text-slate-500">({unlocked.length})</span>
            </h2>
            {unlocked.length === 0 ? (
              <div className="card">
                <EmptyState
                  compact
                  icon={Trophy}
                  title="Nothing unlocked yet"
                  description="Log a study session to start earning badges."
                />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {unlocked.map((achievement) => (
                  <AchievementBadge key={achievement.id} achievement={achievement} />
                ))}
              </div>
            )}
          </section>

          {locked.length > 0 && (
            <section aria-labelledby="locked-heading">
              <h2 id="locked-heading" className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
                <Lock size={18} className="text-slate-400" aria-hidden="true" />
                Locked
                <span className="text-sm font-normal text-slate-500">({locked.length})</span>
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {locked.map((achievement) => (
                  <AchievementBadge key={achievement.id} achievement={achievement} />
                ))}
              </div>
            </section>
          )}

          <Card title="How XP works" icon={Info}>
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {XP_RULES_TEXT.map((rule) => (
                <div key={rule.label}>
                  <dt className="text-sm font-medium text-white">{rule.label}</dt>
                  <dd className="text-sm text-slate-400">{rule.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      )}
    </div>
  );
}