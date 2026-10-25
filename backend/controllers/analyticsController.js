import LearningGoal from '../models/LearningGoal.js';
import LearningTopic from '../models/LearningTopic.js';
import StudySession from '../models/StudySession.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  addDaysToKey,
  dateKeyRangeToUtc,
  endOfMonthKey,
  enumerateKeys,
  startOfMonthKey,
  startOfWeekKey,
  toDateKey,
  todayKey,
  weekdayIndex,
} from '../utils/dateUtils.js';
import { getDailyTotals, secondsToHours, toObjectId } from '../utils/progress.js';

const RANGE_DAYS = { '7d': 7, '30d': 30, '90d': 90, '365d': 365 };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const round2 = (n) => Math.round(n * 100) / 100;

const parseRange = (value) => {
  const range = value || '30d';
  const days = RANGE_DAYS[range];
  if (!days) throw ApiError.badRequest('range must be one of 7d, 30d, 90d, 365d');
  return { range, days };
};

const intParam = (value, fallback, min, max) => {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

const getWindow = (timezone, days) => {
  const today = todayKey(timezone);
  return { today, startKey: addDaysToKey(today, -(days - 1)), endKey: today };
};

// The first day the app has any data for this user. Days before it are
// "not tracked" (null) instead of zero.
const getTrackingStartKey = async (user) => {
  const first = await StudySession.findOne({ user: user._id, status: 'completed' })
    .sort({ dateKey: 1 })
    .select('dateKey')
    .lean();
  const created = toDateKey(user.createdAt, user.timezone);
  return first && first.dateKey < created ? first.dateKey : created;
};

// First day of the month that is `n` months before the month of `key`.
const monthStartBack = (key, n) => {
  const year = Number(key.slice(0, 4));
  const month = Number(key.slice(5, 7)) - 1 - n;
  return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
};

// GET /api/analytics/summary?range=7d|30d|90d|365d
// Daily study hours with a 7-day moving average (the activity trend).
export const getSummary = asyncHandler(async (req, res) => {
  const { range, days } = parseRange(req.query.range);
  const { startKey, endKey } = getWindow(req.user.timezone, days);
  const prevEnd = addDaysToKey(startKey, -1);
  const prevStart = addDaysToKey(startKey, -days);

  const [rows, prevRows, trackingStartKey] = await Promise.all([
    getDailyTotals(req.user._id, startKey, endKey),
    getDailyTotals(req.user._id, prevStart, prevEnd),
    getTrackingStartKey(req.user),
  ]);

  const dayMap = new Map(rows.map((row) => [row.dateKey, row]));
  const trackedHours = [];
  let totalSeconds = 0;
  let totalSessions = 0;
  let activeDays = 0;
  let trackedDays = 0;
  let best = null;

  const points = enumerateKeys(startKey, endKey).map((dateKey) => {
    if (dateKey < trackingStartKey) {
      return { dateKey, tracked: false, hours: null, sessions: null, avg7: null };
    }

    const row = dayMap.get(dateKey);
    const seconds = row ? row.seconds : 0;
    const hours = secondsToHours(seconds);

    trackedDays += 1;
    totalSeconds += seconds;
    totalSessions += row ? row.sessions : 0;
    if (seconds > 0) activeDays += 1;
    if (seconds > 0 && (!best || seconds > best.seconds)) best = { dateKey, seconds };

    trackedHours.push(hours);
    const recent = trackedHours.slice(-7);
    const avg7 = round2(recent.reduce((sum, h) => sum + h, 0) / recent.length);

    return { dateKey, tracked: true, hours, sessions: row ? row.sessions : 0, avg7 };
  });

  const prevSeconds = prevRows.reduce((sum, row) => sum + row.seconds, 0);

  res.json({
    success: true,
    data: {
      range,
      days,
      startKey,
      endKey,
      trackingStartKey,
      points,
      totals: {
        hours: secondsToHours(totalSeconds),
        sessions: totalSessions,
        activeDays,
        trackedDays,
        avgHoursPerTrackedDay: trackedDays ? round2(totalSeconds / 3600 / trackedDays) : null,
        avgHoursPerActiveDay: activeDays ? round2(totalSeconds / 3600 / activeDays) : null,
        bestDay: best ? { dateKey: best.dateKey, hours: secondsToHours(best.seconds) } : null,
      },
      // A comparison is only returned when the previous period has real data.
      previous:
        prevSeconds > 0
          ? {
              hours: secondsToHours(prevSeconds),
              change: round2((totalSeconds - prevSeconds) / 3600),
              percentChange: Math.round(((totalSeconds - prevSeconds) / prevSeconds) * 100),
            }
          : null,
      hasData: totalSeconds > 0,
    },
  });
});

// GET /api/analytics/by-topic?range=
export const getByTopic = asyncHandler(async (req, res) => {
  const { range, days } = parseRange(req.query.range);
  const { startKey, endKey } = getWindow(req.user.timezone, days);

  const rows = await StudySession.aggregate([
    {
      $match: {
        user: toObjectId(req.user._id),
        status: 'completed',
        dateKey: { $gte: startKey, $lte: endKey },
      },
    },
    { $group: { _id: '$topic', seconds: { $sum: '$durationSeconds' }, sessions: { $sum: 1 } } },
    { $sort: { seconds: -1 } },
  ]);

  const topicDocs = await LearningTopic.find({
    user: req.user._id,
    _id: { $in: rows.map((row) => row._id) },
  }).select('name color category');
  const topicMap = new Map(topicDocs.map((topic) => [String(topic._id), topic]));

  const totalSeconds = rows.reduce((sum, row) => sum + row.seconds, 0);

  const topics = rows
    .filter((row) => topicMap.has(String(row._id)))
    .map((row) => {
      const topic = topicMap.get(String(row._id));
      return {
        id: String(topic._id),
        name: topic.name,
        color: topic.color,
        category: topic.category,
        seconds: row.seconds,
        hours: secondsToHours(row.seconds),
        sessions: row.sessions,
        percent: totalSeconds > 0 ? Math.round((row.seconds / totalSeconds) * 100) : 0,
      };
    });

  res.json({
    success: true,
    data: {
      range,
      startKey,
      endKey,
      totalSeconds,
      totalHours: secondsToHours(totalSeconds),
      topics,
      hasData: totalSeconds > 0,
    },
  });
});

// GET /api/analytics/goals?range=
// Goals created and completed per week, status breakdown and completion rate.
export const getGoalStats = asyncHandler(async (req, res) => {
  const { range, days } = parseRange(req.query.range);
  const timezone = req.user.timezone;
  const { startKey, endKey } = getWindow(timezone, days);
  const { start, endExclusive } = dateKeyRangeToUtc(startKey, endKey, timezone);

  const [statusRows, completed, created, trackingStartKey] = await Promise.all([
    LearningGoal.aggregate([
      { $match: { user: toObjectId(req.user._id) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    LearningGoal.find({
      user: req.user._id,
      status: 'completed',
      completedAt: { $gte: start, $lt: endExclusive },
    })
      .sort({ completedAt: -1 })
      .populate({ path: 'topic', select: 'name color' }),
    LearningGoal.find({ user: req.user._id, createdAt: { $gte: start, $lt: endExclusive } }).select(
      'createdAt'
    ),
    getTrackingStartKey(req.user),
  ]);

  const statusCounts = { active: 0, completed: 0, archived: 0 };
  statusRows.forEach((row) => {
    statusCounts[row._id] = row.count;
  });

  const weekBuckets = new Map();
  for (let key = startOfWeekKey(startKey); key <= endKey; key = addDaysToKey(key, 7)) {
    weekBuckets.set(key, { completed: 0, created: 0 });
  }
  completed.forEach((goal) => {
    const bucket = weekBuckets.get(startOfWeekKey(toDateKey(goal.completedAt, timezone)));
    if (bucket) bucket.completed += 1;
  });
  created.forEach((goal) => {
    const bucket = weekBuckets.get(startOfWeekKey(toDateKey(goal.createdAt, timezone)));
    if (bucket) bucket.created += 1;
  });

  const series = [...weekBuckets.entries()].map(([weekStart, bucket]) => {
    const weekEnd = addDaysToKey(weekStart, 6);
    const tracked = weekEnd >= trackingStartKey;
    return {
      weekStart,
      weekEnd,
      tracked,
      completed: tracked ? bucket.completed : null,
      created: tracked ? bucket.created : null,
    };
  });

  const finished = statusCounts.active + statusCounts.completed;

  res.json({
    success: true,
    data: {
      range,
      startKey,
      endKey,
      statusCounts,
      // Archived goals are excluded: they were neither finished nor pending.
      completionRate: finished > 0 ? Math.round((statusCounts.completed / finished) * 100) : null,
      completedInRange: completed.length,
      createdInRange: created.length,
      series,
      recentCompleted: completed.slice(0, 10).map((goal) => ({
        id: String(goal._id),
        title: goal.title,
        priority: goal.priority,
        completedAt: goal.completedAt,
        topic: goal.topic ? { id: String(goal.topic._id), name: goal.topic.name, color: goal.topic.color } : null,
      })),
    },
  });
});

// GET /api/analytics/weekly?weeks=8
// Hours per week (Monday to Sunday) plus the average hours per weekday.
export const getWeekly = asyncHandler(async (req, res) => {
  const weeks = intParam(req.query.weeks, 8, 1, 26);
  const today = todayKey(req.user.timezone);
  const currentWeekStart = startOfWeekKey(today);
  const firstWeekStart = addDaysToKey(currentWeekStart, -7 * (weeks - 1));

  const [rows, trackingStartKey] = await Promise.all([
    getDailyTotals(req.user._id, firstWeekStart, today),
    getTrackingStartKey(req.user),
  ]);
  const dayMap = new Map(rows.map((row) => [row.dateKey, row]));

  const series = [];
  for (let i = 0; i < weeks; i += 1) {
    const weekStart = addDaysToKey(firstWeekStart, 7 * i);
    const weekEnd = addDaysToKey(weekStart, 6);
    const tracked = weekEnd >= trackingStartKey;

    let seconds = 0;
    let sessions = 0;
    let activeDays = 0;
    for (const key of enumerateKeys(weekStart, weekEnd)) {
      const row = dayMap.get(key);
      if (!row) continue;
      seconds += row.seconds;
      sessions += row.sessions;
      if (row.seconds > 0) activeDays += 1;
    }

    series.push({
      weekStart,
      weekEnd,
      isCurrent: weekStart === currentWeekStart,
      tracked,
      hours: tracked ? secondsToHours(seconds) : null,
      sessions: tracked ? sessions : null,
      activeDays: tracked ? activeDays : null,
    });
  }

  // Average hours per weekday, counting only tracked days up to today.
  const weekdaySeconds = Array(7).fill(0);
  const weekdayDays = Array(7).fill(0);
  for (const key of enumerateKeys(firstWeekStart, today)) {
    if (key < trackingStartKey) continue;
    const index = weekdayIndex(key);
    weekdayDays[index] += 1;
    weekdaySeconds[index] += dayMap.get(key)?.seconds || 0;
  }

  const weekdays = WEEKDAYS.map((label, index) => ({
    label,
    trackedDays: weekdayDays[index],
    totalHours: secondsToHours(weekdaySeconds[index]),
    avgHours: weekdayDays[index] ? round2(weekdaySeconds[index] / 3600 / weekdayDays[index]) : null,
  }));

  res.json({
    success: true,
    data: {
      weeks,
      trackingStartKey,
      weeklyGoalHours: req.user.weeklyGoalHours,
      series,
      weekdays,
      hasData: series.some((week) => (week.hours || 0) > 0),
    },
  });
});

// GET /api/analytics/monthly?months=6
export const getMonthly = asyncHandler(async (req, res) => {
  const months = intParam(req.query.months, 6, 1, 12);
  const today = todayKey(req.user.timezone);
  const currentMonthStart = startOfMonthKey(today);
  const firstMonthStart = monthStartBack(currentMonthStart, months - 1);

  const [rows, trackingStartKey] = await Promise.all([
    getDailyTotals(req.user._id, firstMonthStart, today),
    getTrackingStartKey(req.user),
  ]);

  const series = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const monthStart = monthStartBack(currentMonthStart, i);
    const monthEnd = endOfMonthKey(monthStart);
    const prefix = monthStart.slice(0, 7);
    const tracked = monthEnd >= trackingStartKey;

    let seconds = 0;
    let sessions = 0;
    let activeDays = 0;
    for (const row of rows) {
      if (!row.dateKey.startsWith(prefix)) continue;
      seconds += row.seconds;
      sessions += row.sessions;
      if (row.seconds > 0) activeDays += 1;
    }

    series.push({
      monthStart,
      label: `${MONTHS[Number(prefix.slice(5, 7)) - 1]} ${prefix.slice(2, 4)}`,
      isCurrent: monthStart === currentMonthStart,
      tracked,
      hours: tracked ? secondsToHours(seconds) : null,
      sessions: tracked ? sessions : null,
      activeDays: tracked ? activeDays : null,
    });
  }

  res.json({
    success: true,
    data: {
      months,
      trackingStartKey,
      series,
      hasData: series.some((month) => (month.hours || 0) > 0),
    },
  });
});