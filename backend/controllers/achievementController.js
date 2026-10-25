import Achievement from '../models/Achievement.js';
import UserAchievement from '../models/UserAchievement.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { evaluateAchievements, getUserStats } from '../utils/achievementEngine.js';

const serializeAchievement = (achievement, stats, unlockedAt) => {
  const unlocked = Boolean(unlockedAt);
  const raw = stats ? stats[achievement.conditionType] ?? 0 : 0;
  const current = unlocked ? achievement.threshold : Math.min(raw, achievement.threshold);

  return {
    id: String(achievement._id),
    key: achievement.key,
    title: achievement.title,
    description: achievement.description,
    icon: achievement.icon,
    color: achievement.color,
    conditionType: achievement.conditionType,
    threshold: achievement.threshold,
    unlocked,
    unlockedAt: unlockedAt || null,
    progress: {
      current,
      target: achievement.threshold,
      percent: Math.min(100, Math.round((current / achievement.threshold) * 100)),
    },
  };
};

// GET /api/achievements
// Every active achievement with the current user's unlock status and progress.
export const listAchievements = asyncHandler(async (req, res) => {
  const [achievements, unlockedRows, stats] = await Promise.all([
    Achievement.find({ isActive: true }).sort({ sortOrder: 1 }),
    UserAchievement.find({ user: req.user._id }).select('achievement unlockedAt'),
    getUserStats(req.user),
  ]);

  const unlockedMap = new Map(unlockedRows.map((row) => [String(row.achievement), row.unlockedAt]));
  const data = achievements.map((achievement) =>
    serializeAchievement(achievement, stats, unlockedMap.get(String(achievement._id)))
  );

  res.json({
    success: true,
    data,
    meta: {
      unlocked: data.filter((item) => item.unlocked).length,
      total: data.length,
    },
  });
});

// GET /api/achievements/unlocked
// Only the current user's unlocked achievements, newest first.
export const listUnlocked = asyncHandler(async (req, res) => {
  const rows = await UserAchievement.find({ user: req.user._id })
    .sort({ unlockedAt: -1 })
    .populate('achievement');

  const data = rows
    .filter((row) => row.achievement)
    .map((row) => serializeAchievement(row.achievement, null, row.unlockedAt));

  res.json({ success: true, data, meta: { unlocked: data.length } });
});

// POST /api/achievements/evaluate
// Checks every condition against real activity and unlocks what is earned.
// Duplicates are impossible (unique index), so this is safe to call repeatedly.
export const evaluate = asyncHandler(async (req, res) => {
  const newAchievements = await evaluateAchievements(req.user);
  res.json({
    success: true,
    message: newAchievements.length ? 'New achievements unlocked' : 'No new achievements',
    data: { newAchievements },
  });
});