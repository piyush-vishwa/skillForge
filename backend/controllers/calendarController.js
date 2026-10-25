import LearningGoal from '../models/LearningGoal.js';
import Note from '../models/Note.js';
import StudySession from '../models/StudySession.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  dateKeyRangeToUtc,
  diffDays,
  endOfMonthKey,
  enumerateKeys,
  isValidDateKey,
  startOfMonthKey,
  toDateKey,
  todayKey,
} from '../utils/dateUtils.js';
import { getDailyTotals, secondsToHours } from '../utils/progress.js';
import { QUALIFYING_DAY_MINUTES } from '../utils/xp.js';

// A 6-week calendar grid is 42 days, so this leaves room for wider views.
const MAX_RANGE_DAYS = 100;
const TOPIC_POPULATE = { path: 'topic', select: 'name color category' };

const invalid = (field, message) => new ApiError(422, message, [{ field, message }]);

const goalSummary = (goal) => ({
  id: String(goal._id),
  title: goal.title,
  type: goal.type,
  targetType: goal.targetType,
  priority: goal.priority,
  status: goal.status,
  dueDate: goal.dueDate,
  topic: goal.topic ? { id: String(goal.topic._id), name: goal.topic.name, color: goal.topic.color } : null,
});

const pushTo = (map, key, value) => {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
};

// GET /api/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD
// Defaults to the current month. One entry per calendar day in the range.
export const getCalendar = asyncHandler(async (req, res) => {
  const timezone = req.user.timezone;
  const today = todayKey(timezone);
  const from = req.query.from || startOfMonthKey(today);
  const to = req.query.to || endOfMonthKey(from);

  if (to < from) throw invalid('to', 'to cannot be before from');
  if (diffDays(from, to) + 1 > MAX_RANGE_DAYS) {
    throw invalid('to', `Range cannot be longer than ${MAX_RANGE_DAYS} days`);
  }

  const { start, endExclusive } = dateKeyRangeToUtc(from, to, timezone);

  const [totals, goalsDue, goalsDone] = await Promise.all([
    getDailyTotals(req.user._id, from, to),
    LearningGoal.find({
      user: req.user._id,
      dueDate: { $gte: from, $lte: to },
      status: { $ne: 'archived' },
    }).populate(TOPIC_POPULATE),
    LearningGoal.find({
      user: req.user._id,
      status: 'completed',
      completedAt: { $gte: start, $lt: endExclusive },
    }).populate(TOPIC_POPULATE),
  ]);

  const totalsMap = new Map(totals.map((row) => [row.dateKey, row]));
  const dueMap = new Map();
  const doneMap = new Map();
  goalsDue.forEach((goal) => pushTo(dueMap, goal.dueDate, goalSummary(goal)));
  goalsDone.forEach((goal) => pushTo(doneMap, toDateKey(goal.completedAt, timezone), goalSummary(goal)));

  const qualifyingSeconds = QUALIFYING_DAY_MINUTES * 60;
  let totalSeconds = 0;
  let activeDays = 0;
  let qualifyingDays = 0;

  const days = enumerateKeys(from, to).map((dateKey) => {
    const isFuture = dateKey > today;
    const row = totalsMap.get(dateKey);
    const seconds = row ? row.seconds : 0;
    const qualifying = seconds >= qualifyingSeconds;

    if (!isFuture) {
      totalSeconds += seconds;
      if (seconds > 0) activeDays += 1;
      if (qualifying) qualifyingDays += 1;
    }

    return {
      dateKey,
      isToday: dateKey === today,
      isFuture,
      // Future days have no data yet, which is different from zero.
      hours: isFuture ? null : secondsToHours(seconds),
      sessions: isFuture ? null : row ? row.sessions : 0,
      qualifying,
      goalsDue: dueMap.get(dateKey) || [],
      goalsCompleted: doneMap.get(dateKey) || [],
    };
  });

  res.json({
    success: true,
    data: {
      from,
      to,
      today,
      days,
      totals: {
        hours: secondsToHours(totalSeconds),
        activeDays,
        qualifyingDays,
        goalsDue: goalsDue.length,
        goalsCompleted: goalsDone.length,
      },
    },
  });
});

// GET /api/calendar/day?date=YYYY-MM-DD   (defaults to today)
// Everything the user did or planned on one day.
export const getDay = asyncHandler(async (req, res) => {
  const timezone = req.user.timezone;
  const today = todayKey(timezone);
  const date = req.query.date || today;

  if (!isValidDateKey(date)) throw invalid('date', 'Date must be a valid date (YYYY-MM-DD)');

  const { start, endExclusive } = dateKeyRangeToUtc(date, date, timezone);

  const [sessions, goalsDue, goalsDone, notes] = await Promise.all([
    StudySession.find({ user: req.user._id, status: 'completed', dateKey: date })
      .sort({ startedAt: 1 })
      .populate(TOPIC_POPULATE),
    LearningGoal.find({
      user: req.user._id,
      dueDate: date,
      status: { $ne: 'archived' },
    }).populate(TOPIC_POPULATE),
    LearningGoal.find({
      user: req.user._id,
      status: 'completed',
      completedAt: { $gte: start, $lt: endExclusive },
    }).populate(TOPIC_POPULATE),
    Note.find({ user: req.user._id, createdAt: { $gte: start, $lt: endExclusive } })
      .sort({ createdAt: -1 })
      .populate(TOPIC_POPULATE),
  ]);

  const totalSeconds = sessions.reduce((sum, session) => sum + session.durationSeconds, 0);

  res.json({
    success: true,
    data: {
      dateKey: date,
      isToday: date === today,
      isFuture: date > today,
      totalSeconds,
      totalHours: secondsToHours(totalSeconds),
      qualifying: totalSeconds >= QUALIFYING_DAY_MINUTES * 60,
      sessions: sessions.map((session) => session.toJSON()),
      goalsDue: goalsDue.map(goalSummary),
      goalsCompleted: goalsDone.map(goalSummary),
      notes: notes.map((note) => ({
        id: String(note._id),
        title: note.title,
        topic: note.topic
          ? { id: String(note.topic._id), name: note.topic.name, color: note.topic.color }
          : null,
        createdAt: note.createdAt,
      })),
    },
  });
});