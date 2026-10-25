import mongoose from 'mongoose';
import StudySession from '../models/StudySession.js';
import { QUALIFYING_DAY_MINUTES } from './xp.js';
import { endOfWeekKey, startOfWeekKey, todayKey } from './dateUtils.js';
import { computeStreaks, getWeekActivity } from './streak.js';

export const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));

export const secondsToHours = (seconds) => Math.round((seconds / 3600) * 100) / 100;

// Per-day study totals from completed sessions (grouped by the session's dateKey).
// Optional filters: date-key range and topic.
export const getDailyTotals = async (userId, startKey = null, endKey = null, topicId = null) => {
  const match = { user: toObjectId(userId), status: 'completed' };
  if (startKey || endKey) {
    match.dateKey = {};
    if (startKey) match.dateKey.$gte = startKey;
    if (endKey) match.dateKey.$lte = endKey;
  }
  if (topicId) match.topic = toObjectId(topicId);

  const rows = await StudySession.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$dateKey',
        seconds: { $sum: '$durationSeconds' },
        sessions: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return rows.map((row) => ({
    dateKey: row._id,
    seconds: row.seconds,
    sessions: row.sessions,
  }));
};

// Days on which total study time reached the qualifying threshold.
export const getQualifyingKeys = async (userId) => {
  const totals = await getDailyTotals(userId);
  const threshold = QUALIFYING_DAY_MINUTES * 60;
  return totals.filter((day) => day.seconds >= threshold).map((day) => day.dateKey);
};

// Streak numbers plus the Mon..Sun activity strip for the current week.
export const getStreakInfo = async (user) => {
  const today = todayKey(user.timezone);
  const keys = await getQualifyingKeys(user._id);
  const streaks = computeStreaks(keys, today);
  const week = getWeekActivity(keys, today);

  return {
    today,
    ...streaks,
    week,
    activeDaysThisWeek: week.filter((day) => day.active).length,
  };
};

// Study time for the current week versus the user's weekly goal.
export const getWeekStudy = async (user) => {
  const today = todayKey(user.timezone);
  const startKey = startOfWeekKey(today);
  const endKey = endOfWeekKey(today);
  const days = await getDailyTotals(user._id, startKey, endKey);
  const totalSeconds = days.reduce((sum, day) => sum + day.seconds, 0);
  const targetHours = user.weeklyGoalHours || 10;
  const hours = secondsToHours(totalSeconds);

  return {
    startKey,
    endKey,
    totalSeconds,
    hours,
    targetHours,
    percent: Math.min(100, Math.round((hours / targetHours) * 100)),
    isTargetMet: hours >= targetHours,
  };
};

// The period of study time a goal is measured over.
export const getGoalWindow = (goal, today) => {
  if (goal.type === 'daily') return { startKey: today, endKey: today };
  if (goal.type === 'weekly') {
    return { startKey: startOfWeekKey(today), endKey: endOfWeekKey(today) };
  }
  const startKey = goal.startDate;
  let endKey;
  if (goal.dueDate && goal.dueDate >= startKey) endKey = goal.dueDate;
  else endKey = today >= startKey ? today : startKey;
  return { startKey, endKey };
};

const buildProgress = (goal, current, window) => {
  const target = goal.targetValue;
  const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  return {
    current,
    target,
    unit: goal.targetType === 'hours' ? 'hours' : goal.unit || '',
    percent,
    remaining: Math.max(0, Math.round((target - current) * 100) / 100),
    isTargetMet: current >= target,
    windowStart: window.startKey,
    windowEnd: window.endKey,
  };
};

// Computes progress for many goals using ONE sessions query.
// Returns a Map: goalId (string) -> progress object.
// Hour goals: sum of completed-session time on the goal's topic (or all topics
// when the goal has none) inside the goal's window.
// Quantity goals: currentQuantity, capped at the target.
// Completed goals: the frozen completedValue.
export const computeProgressForGoals = async (userId, goals, timezone) => {
  const today = todayKey(timezone);
  const result = new Map();
  const hourGoals = [];

  for (const goal of goals) {
    const window = getGoalWindow(goal, today);

    if (goal.status === 'completed' && goal.completedValue !== null && goal.completedValue !== undefined) {
      result.set(String(goal._id), buildProgress(goal, goal.completedValue, window));
    } else if (goal.targetType === 'quantity') {
      const current = Math.min(goal.currentQuantity || 0, goal.targetValue);
      result.set(String(goal._id), buildProgress(goal, current, window));
    } else {
      hourGoals.push({ goal, window });
    }
  }

  if (hourGoals.length > 0) {
    const minStart = hourGoals.reduce((min, g) => (g.window.startKey < min ? g.window.startKey : min), hourGoals[0].window.startKey);
    const maxEnd = hourGoals.reduce((max, g) => (g.window.endKey > max ? g.window.endKey : max), hourGoals[0].window.endKey);

    const sessions = await StudySession.find({
      user: userId,
      status: 'completed',
      dateKey: { $gte: minStart, $lte: maxEnd },
    })
      .select('dateKey topic durationSeconds')
      .lean();

    for (const { goal, window } of hourGoals) {
      const topicId = goal.topic ? String(goal.topic._id || goal.topic) : null;
      let seconds = 0;
      for (const session of sessions) {
        if (session.dateKey < window.startKey || session.dateKey > window.endKey) continue;
        if (topicId && String(session.topic) !== topicId) continue;
        seconds += session.durationSeconds;
      }
      result.set(String(goal._id), buildProgress(goal, secondsToHours(seconds), window));
    }
  }

  return result;
};

// Goals (mongoose docs) -> plain JSON objects that include a `progress` field.
export const withProgress = async (userId, goals, timezone) => {
  const map = await computeProgressForGoals(userId, goals, timezone);
  return goals.map((goal) => {
    const plain = typeof goal.toJSON === 'function' ? goal.toJSON() : { ...goal };
    return { ...plain, progress: map.get(String(goal._id)) };
  });
};