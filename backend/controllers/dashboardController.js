import Achievement from '../models/Achievement.js';
import LearningGoal from '../models/LearningGoal.js';
import LearningTopic from '../models/LearningTopic.js';
import Note from '../models/Note.js';
import StudySession from '../models/StudySession.js';
import UserAchievement from '../models/UserAchievement.js';
import XpEvent from '../models/XpEvent.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  addDaysToKey,
  dateKeyRangeToUtc,
  endOfMonthKey,
  endOfWeekKey,
  enumerateKeys,
  startOfMonthKey,
  startOfWeekKey,
  toDateKey,
  todayKey,
  weekdayIndex,
} from '../utils/dateUtils.js';
import {
  getDailyTotals,
  getStreakInfo,
  getWeekStudy,
  secondsToHours,
  toObjectId,
  withProgress,
} from '../utils/progress.js';
import { getLevelProgress } from '../utils/xp.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TOPIC_POPULATE = { path: 'topic', select: 'name color category' };
const PREVIEW_LENGTH = 140;

const clampLimit = (value, fallback = 4) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(Math.floor(n), 12);
};

const sumXp = async (userId, fromKey, toKey) => {
  const rows = await XpEvent.aggregate([
    { $match: { user: toObjectId(userId), dateKey: { $gte: fromKey, $lte: toKey } } },
    { $group: { _id: null, total: { $sum: '$xp' } } },
  ]);
  return rows[0]?.total || 0;
};

// GET /api/dashboard/stats
export const getStats = asyncHandler(async (req, res) => {
  const user = req.user;
  const today = todayKey(user.timezone);
  const weekStart = startOfWeekKey(today);
  const weekEnd = endOfWeekKey(today);
  const prevWeekStart = addDaysToKey(weekStart, -7);
  const prevWeekEnd = addDaysToKey(weekStart, -1);

  const [streak, week, weeklyXp, lastWeekXp, unlocked, totalBadges, totals] = await Promise.all([
    getStreakInfo(user),
    getWeekStudy(user),
    sumXp(user._id, weekStart, weekEnd),
    sumXp(user._id, prevWeekStart, prevWeekEnd),
    UserAchievement.countDocuments({ user: user._id }),
    Achievement.countDocuments({ isActive: true }),
    StudySession.aggregate([
      { $match: { user: toObjectId(user._id), status: 'completed' } },
      { $group: { _id: null, seconds: { $sum: '$durationSeconds' }, sessions: { $sum: 1 } } },
    ]),
  ]);

  const totalSeconds = totals[0]?.seconds || 0;

  res.json({
    success: true,
    data: {
      xp: {
        ...getLevelProgress(user.totalXp),
        weeklyXp,
        lastWeekXp,
        weeklyChange: weeklyXp - lastWeekXp,
        // A comparison is only meaningful when last week had XP.
        hasLastWeekData: lastWeekXp > 0,
      },
      streak: {
        current: streak.current,
        best: streak.best,
        studiedToday: streak.studiedToday,
        activeDaysThisWeek: streak.activeDaysThisWeek,
      },
      weeklyGoal: week,
      badges: { unlocked, total: totalBadges },
      totals: {
        seconds: totalSeconds,
        hours: secondsToHours(totalSeconds),
        sessions: totals[0]?.sessions || 0,
      },
    },
  });
});

// GET /api/dashboard/chart?range=week|month
// Returns BOTH metrics for each day (hours and completed topics), so the
// frontend toggle needs no second request. Future days have null values, which
// the chart treats as "no data yet" instead of zero.
export const getChart = asyncHandler(async (req, res) => {
  const range = req.query.range || 'week';
  if (!['week', 'month'].includes(range)) {
    throw ApiError.badRequest('range must be "week" or "month"');
  }

  const timezone = req.user.timezone;
  const today = todayKey(timezone);
  const startKey = range === 'week' ? startOfWeekKey(today) : startOfMonthKey(today);
  const endKey = range === 'week' ? endOfWeekKey(today) : endOfMonthKey(today);
  const { start, endExclusive } = dateKeyRangeToUtc(startKey, endKey, timezone);

  const [days, completedTopics] = await Promise.all([
    getDailyTotals(req.user._id, startKey, endKey),
    LearningTopic.find({
      user: req.user._id,
      completedAt: { $gte: start, $lt: endExclusive },
    }).select('completedAt'),
  ]);

  const dayMap = new Map(days.map((day) => [day.dateKey, day]));
  const topicMap = new Map();
  for (const topic of completedTopics) {
    const key = toDateKey(topic.completedAt, timezone);
    topicMap.set(key, (topicMap.get(key) || 0) + 1);
  }

  let totalSeconds = 0;
  let totalSessions = 0;
  let activeDays = 0;
  let topicsCompleted = 0;

  const points = enumerateKeys(startKey, endKey).map((dateKey) => {
    const isFuture = dateKey > today;
    const day = dayMap.get(dateKey);
    const seconds = day ? day.seconds : 0;
    const topics = topicMap.get(dateKey) || 0;

    if (!isFuture) {
      totalSeconds += seconds;
      totalSessions += day ? day.sessions : 0;
      topicsCompleted += topics;
      if (seconds > 0) activeDays += 1;
    }

    return {
      dateKey,
      label: range === 'week' ? WEEKDAYS[weekdayIndex(dateKey)] : String(Number(dateKey.slice(8))),
      isToday: dateKey === today,
      isFuture,
      hours: isFuture ? null : secondsToHours(seconds),
      sessions: isFuture ? null : day ? day.sessions : 0,
      topicsCompleted: isFuture ? null : topics,
    };
  });

  res.json({
    success: true,
    data: {
      range,
      startKey,
      endKey,
      today,
      points,
      totals: {
        hours: secondsToHours(totalSeconds),
        sessions: totalSessions,
        activeDays,
        topicsCompleted,
      },
      hasData: totalSeconds > 0 || topicsCompleted > 0,
    },
  });
});

// GET /api/dashboard/recent-topics?limit=4
export const getRecentTopics = asyncHandler(async (req, res) => {
  const limit = clampLimit(req.query.limit);

  // Most recently studied first; topics never studied fall back to updatedAt.
  const topics = await LearningTopic.find({ user: req.user._id })
    .sort({ lastStudiedAt: -1, updatedAt: -1 })
    .limit(limit);

  const ids = topics.map((topic) => topic._id);
  const rows = ids.length
    ? await StudySession.aggregate([
        { $match: { user: toObjectId(req.user._id), status: 'completed', topic: { $in: ids } } },
        { $group: { _id: '$topic', seconds: { $sum: '$durationSeconds' }, sessions: { $sum: 1 } } },
      ])
    : [];
  const stats = new Map(rows.map((row) => [String(row._id), row]));

  res.json({
    success: true,
    data: topics.map((topic) => {
      const stat = stats.get(String(topic._id));
      return {
        ...topic.toJSON(),
        studySeconds: stat ? stat.seconds : 0,
        studyHours: stat ? secondsToHours(stat.seconds) : 0,
        sessionsCount: stat ? stat.sessions : 0,
      };
    }),
  });
});

// GET /api/dashboard/recent-notes?limit=4
export const getRecentNotes = asyncHandler(async (req, res) => {
  const limit = clampLimit(req.query.limit);

  const notes = await Note.find({ user: req.user._id })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .populate(TOPIC_POPULATE);

  res.json({
    success: true,
    data: notes.map((note) => {
      const { content, ...rest } = note.toJSON();
      const text = content || '';
      return {
        ...rest,
        preview: text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH).trimEnd()}...` : text,
      };
    }),
  });
});

// GET /api/dashboard/streak
export const getStreak = asyncHandler(async (req, res) => {
  const streak = await getStreakInfo(req.user);
  res.json({ success: true, data: streak });
});

// GET /api/dashboard/weekly-targets
// Active weekly goals (hour targets) with progress calculated from this
// week's logged study sessions, plus the overall weekly study goal.
export const getWeeklyTargets = asyncHandler(async (req, res) => {
  const goals = await LearningGoal.find({
    user: req.user._id,
    status: 'active',
    type: 'weekly',
  })
    .sort({ createdAt: -1 })
    .limit(8)
    .populate(TOPIC_POPULATE);

  const [targets, week] = await Promise.all([
    withProgress(req.user._id, goals, req.user.timezone),
    getWeekStudy(req.user),
  ]);

  res.json({ success: true, data: { targets, week } });
});