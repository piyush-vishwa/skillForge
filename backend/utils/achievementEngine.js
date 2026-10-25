import User from '../models/User.js';
import XpEvent from '../models/XpEvent.js';
import Achievement from '../models/Achievement.js';
import UserAchievement from '../models/UserAchievement.js';
import Notification from '../models/Notification.js';
import StudySession from '../models/StudySession.js';
import LearningTopic from '../models/LearningTopic.js';
import LearningGoal from '../models/LearningGoal.js';
import Note from '../models/Note.js';
import {
  QUALIFYING_DAY_MINUTES,
  STREAK_MILESTONES,
  XP_EVENT_TYPES,
  XP_RULES,
  calcSessionXp,
  getLevelTitle,
  levelFromXp,
  xpKeys,
} from './xp.js';
import { todayKey } from './dateUtils.js';
import { getDailyTotals, getStreakInfo, getWeekStudy, toObjectId } from './progress.js';

// Sessions shorter than this do not count toward session-based achievements,
// so badges cannot be farmed with tiny sessions.
const MIN_ACHIEVEMENT_SESSION_SECONDS = 300;
const MIN_EARLY_SESSION_SECONDS = 600;
const EARLY_BIRD_BEFORE_HOUR = 8;

export const createNotification = (userId, { type = 'system', title, message = '', link = '' }) =>
  Notification.create({ user: userId, type, title, message, link });

// Adds XP exactly once per unique key. Returns { awarded: false } when the
// same event was already rewarded.
export const awardXp = async (
  userId,
  { type, key, xp, description = '', dateKey = null }
) => {
  const amount = Math.floor(Number(xp));
  if (!amount || amount < 1) return { awarded: false, xp: 0 };

  try {
    await XpEvent.create({ user: userId, type, key, xp: amount, description, dateKey });
  } catch (error) {
    if (error?.code === 11000) return { awarded: false, xp: 0, duplicate: true };
    throw error;
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { $inc: { totalXp: amount } },
    { new: true }
  ).select('totalXp');

  const after = updated ? updated.totalXp : amount;
  const before = after - amount;
  const levelBefore = levelFromXp(before);
  const levelAfter = levelFromXp(after);
  const leveledUp = levelAfter > levelBefore;

  if (leveledUp) {
    await createNotification(userId, {
      type: 'level_up',
      title: `Level ${levelAfter} reached`,
      message: `You are now a ${getLevelTitle(levelAfter)}. Keep going!`,
      link: '/progress',
    });
  }

  return { awarded: true, xp: amount, totalXp: after, levelBefore, levelAfter, leveledUp };
};

// Repair helper: rebuilds User.totalXp from the ledger.
export const recalculateTotalXp = async (userId) => {
  const rows = await XpEvent.aggregate([
    { $match: { user: toObjectId(userId) } },
    { $group: { _id: null, total: { $sum: '$xp' } } },
  ]);
  const total = rows[0]?.total || 0;
  await User.findByIdAndUpdate(userId, { totalXp: total });
  return total;
};

// Statistics used by achievement conditions. Keys match ACHIEVEMENT_CONDITIONS.
export const getUserStats = async (user) => {
  const userId = user._id;

  const [
    streak,
    week,
    sessionsCount,
    totals,
    topicsCompleted,
    goalsCompleted,
    notesCount,
    earlySessions,
  ] = await Promise.all([
    getStreakInfo(user),
    getWeekStudy(user),
    StudySession.countDocuments({
      user: userId,
      status: 'completed',
      durationSeconds: { $gte: MIN_ACHIEVEMENT_SESSION_SECONDS },
    }),
    StudySession.aggregate([
      { $match: { user: toObjectId(userId), status: 'completed' } },
      { $group: { _id: null, seconds: { $sum: '$durationSeconds' } } },
    ]),
    LearningTopic.countDocuments({ user: userId, status: 'completed' }),
    LearningGoal.countDocuments({ user: userId, status: 'completed' }),
    Note.countDocuments({ user: userId }),
    StudySession.countDocuments({
      user: userId,
      status: 'completed',
      source: 'timer',
      startHour: { $lt: EARLY_BIRD_BEFORE_HOUR },
      durationSeconds: { $gte: MIN_EARLY_SESSION_SECONDS },
    }),
  ]);

  const totalSeconds = totals[0]?.seconds || 0;

  return {
    streak_days: streak.best,
    sessions_count: sessionsCount,
    total_hours: Math.floor(totalSeconds / 3600),
    topics_completed: topicsCompleted,
    goals_completed: goalsCompleted,
    weekly_goal_met: week.isTargetMet ? 1 : 0,
    early_sessions: earlySessions,
    notes_count: notesCount,
    active_days: streak.totalActiveDays,
  };
};

// Unlocks every achievement whose condition is now met and that the user does
// not already have. Safe to call repeatedly: the unique (user, achievement)
// index prevents duplicates. Returns the achievements unlocked by this call.
export const evaluateAchievements = async (user) => {
  const [achievements, unlocked] = await Promise.all([
    Achievement.find({ isActive: true }).sort({ sortOrder: 1 }),
    UserAchievement.find({ user: user._id }).select('achievement'),
  ]);

  const unlockedIds = new Set(unlocked.map((item) => String(item.achievement)));
  const pending = achievements.filter((a) => !unlockedIds.has(String(a._id)));
  if (pending.length === 0) return [];

  const stats = await getUserStats(user);
  const newlyUnlocked = [];

  for (const achievement of pending) {
    const value = stats[achievement.conditionType] ?? 0;
    if (value < achievement.threshold) continue;

    const unlockedAt = new Date();
    try {
      await UserAchievement.create({
        user: user._id,
        achievement: achievement._id,
        achievementKey: achievement.key,
        unlockedAt,
      });
    } catch (error) {
      if (error?.code === 11000) continue;
      throw error;
    }

    await createNotification(user._id, {
      type: 'achievement',
      title: `Achievement unlocked: ${achievement.title}`,
      message: achievement.description,
      link: '/achievements',
    });

    newlyUnlocked.push({
      id: String(achievement._id),
      key: achievement.key,
      title: achievement.title,
      description: achievement.description,
      icon: achievement.icon,
      color: achievement.color,
      unlockedAt,
    });
  }

  return newlyUnlocked;
};

// Called once after a study session has been saved as completed.
// Awards session XP, the daily bonus and streak milestones (each exactly once)
// and then checks achievements.
export const processStudyActivity = async (user, session) => {
  const minutes = Math.floor(session.durationSeconds / 60);

  const sessionResult = await awardXp(user._id, {
    type: XP_EVENT_TYPES.SESSION,
    key: xpKeys.session(session._id),
    xp: calcSessionXp(session.durationSeconds),
    description: `Studied for ${minutes} min`,
    dateKey: session.dateKey,
  });

  let bonusXp = 0;
  let leveledUp = sessionResult.leveledUp === true;

  const [dayTotal] = await getDailyTotals(user._id, session.dateKey, session.dateKey);
  if (dayTotal && dayTotal.seconds >= QUALIFYING_DAY_MINUTES * 60) {
    const bonus = await awardXp(user._id, {
      type: XP_EVENT_TYPES.DAILY_BONUS,
      key: xpKeys.dailyBonus(session.dateKey),
      xp: XP_RULES.dailyBonus,
      description: 'Daily study bonus',
      dateKey: session.dateKey,
    });
    bonusXp = bonus.xp;
    leveledUp = leveledUp || bonus.leveledUp === true;
  }

  const streak = await getStreakInfo(user);
  let streakXp = 0;
  const streakMilestones = [];

  if (streak.currentStartKey) {
    for (const milestone of STREAK_MILESTONES) {
      if (streak.current < milestone.days) continue;
      const reward = await awardXp(user._id, {
        type: XP_EVENT_TYPES.STREAK,
        key: xpKeys.streak(milestone.days, streak.currentStartKey),
        xp: milestone.xp,
        description: `${milestone.days}-day streak`,
        dateKey: todayKey(user.timezone),
      });
      if (reward.awarded) {
        streakXp += reward.xp;
        streakMilestones.push(milestone.days);
        leveledUp = leveledUp || reward.leveledUp === true;
        await createNotification(user._id, {
          type: 'streak',
          title: `${milestone.days}-day streak!`,
          message: `You studied ${milestone.days} days in a row. +${reward.xp} XP`,
          link: '/progress',
        });
      }
    }
  }

  const newAchievements = await evaluateAchievements(user);
  const fresh = await User.findById(user._id).select('totalXp');

  return {
    sessionXp: sessionResult.xp,
    bonusXp,
    streakXp,
    totalXpAwarded: sessionResult.xp + bonusXp + streakXp,
    streakMilestones,
    newAchievements,
    leveledUp,
    totalXp: fresh ? fresh.totalXp : 0,
    level: levelFromXp(fresh ? fresh.totalXp : 0),
  };
};

// Called after a goal is marked completed. XP is paid once per goal.
export const awardGoalCompletion = async (user, goal) => {
  const reward = await awardXp(user._id, {
    type: XP_EVENT_TYPES.GOAL,
    key: xpKeys.goal(goal._id),
    xp: XP_RULES.goalCompleted,
    description: `Completed goal: ${goal.title}`,
    dateKey: todayKey(user.timezone),
  });

  if (reward.awarded) {
    await createNotification(user._id, {
      type: 'goal',
      title: 'Goal completed',
      message: `${goal.title} (+${reward.xp} XP)`,
      link: '/goals',
    });
  }

  const newAchievements = await evaluateAchievements(user);
  return { xpAwarded: reward.xp, leveledUp: reward.leveledUp === true, newAchievements };
};

// Called when a topic reaches 100%. XP is paid once per topic.
export const awardTopicCompletion = async (user, topic) => {
  const reward = await awardXp(user._id, {
    type: XP_EVENT_TYPES.TOPIC,
    key: xpKeys.topic(topic._id),
    xp: XP_RULES.topicCompleted,
    description: `Completed topic: ${topic.name}`,
    dateKey: todayKey(user.timezone),
  });

  const newAchievements = await evaluateAchievements(user);
  return { xpAwarded: reward.xp, leveledUp: reward.leveledUp === true, newAchievements };
};