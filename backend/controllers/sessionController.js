import LearningTopic from '../models/LearningTopic.js';
import StudySession from '../models/StudySession.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { dateKeyToUtcStart, diffDays, toDateKey, todayKey } from '../utils/dateUtils.js';
import { getDailyTotals, secondsToHours, toObjectId } from '../utils/progress.js';
import { SESSION_LIMITS } from '../utils/xp.js';
import { processStudyActivity } from '../utils/achievementEngine.js';

const TOPIC_POPULATE = { path: 'topic', select: 'name color category' };
const MAX_SECONDS_PER_DAY = 24 * 60 * 60;
const MAX_BACKDATE_DAYS = 365;

const invalid = (field, message) => new ApiError(422, message, [{ field, message }]);

const getLocalHour = (date, timeZone) => {
  const hour = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  return Number(hour) % 24;
};

const serializeSession = (session) => {
  const json = session.toJSON();
  if (session.isOpen) {
    json.elapsedSeconds = session.currentElapsedSeconds();
    json.serverTime = new Date().toISOString();
  }
  return json;
};

const findOwnedSession = async (userId, id) => {
  const session = await StudySession.findOne({ _id: id, user: userId }).populate(TOPIC_POPULATE);
  if (!session) throw ApiError.notFound('Study session not found');
  return session;
};

const assertTopicOwned = async (userId, topicId) => {
  const exists = await LearningTopic.exists({ _id: topicId, user: userId });
  if (!exists) throw invalid('topic', 'Selected topic does not exist');
};

// Study rewards run after the session is already saved. If they fail, the
// session is still stored and the error is logged instead of hiding the save.
const safeProcessActivity = async (user, session) => {
  try {
    const rewards = await processStudyActivity(user, session);
    await StudySession.updateOne({ _id: session._id }, { $set: { xpAwarded: rewards.sessionXp } });
    return { ...rewards, xpAwarded: rewards.totalXpAwarded };
  } catch (error) {
    console.error('[sessions] reward processing failed:', error);
    return null;
  }
};

// GET /api/sessions/active
export const getActiveSession = asyncHandler(async (req, res) => {
  const session = await StudySession.findOne({ user: req.user._id, isOpen: true }).populate(
    TOPIC_POPULATE
  );
  res.json({ success: true, data: { session: session ? serializeSession(session) : null } });
});

// POST /api/sessions/start   body: { topic, notes? }
export const startSession = asyncHandler(async (req, res) => {
  await assertTopicOwned(req.user._id, req.body.topic);

  const open = await StudySession.exists({ user: req.user._id, isOpen: true });
  if (open) {
    throw ApiError.conflict(
      'You already have an open study session. Finish or discard it before starting another.'
    );
  }

  const now = new Date();
  const timezone = req.user.timezone;
  let session;

  try {
    session = await StudySession.create({
      user: req.user._id,
      topic: req.body.topic,
      notes: req.body.notes || '',
      source: 'timer',
      status: 'active',
      startedAt: now,
      lastResumedAt: now,
      accumulatedSeconds: 0,
      dateKey: toDateKey(now, timezone),
      startHour: getLocalHour(now, timezone),
      timezone,
    });
  } catch (error) {
    // The partial unique index catches two simultaneous start requests.
    if (error?.code === 11000) {
      throw ApiError.conflict('You already have an open study session.');
    }
    throw error;
  }

  await session.populate(TOPIC_POPULATE);

  res.status(201).json({
    success: true,
    message: 'Study session started',
    data: { session: serializeSession(session) },
  });
});

// PATCH /api/sessions/:id/pause
export const pauseSession = asyncHandler(async (req, res) => {
  const session = await findOwnedSession(req.user._id, req.params.id);
  if (session.status !== 'active') {
    throw ApiError.conflict('Only a running session can be paused');
  }

  const elapsed = Math.min(session.currentElapsedSeconds(new Date()), SESSION_LIMITS.maxSeconds);

  const updated = await StudySession.findOneAndUpdate(
    { _id: session._id, user: req.user._id, status: 'active', lastResumedAt: session.lastResumedAt },
    { $set: { status: 'paused', accumulatedSeconds: elapsed, lastResumedAt: null } },
    { new: true }
  ).populate(TOPIC_POPULATE);

  if (!updated) throw ApiError.conflict('This session was already changed. Please refresh.');

  res.json({
    success: true,
    message: 'Session paused',
    data: { session: serializeSession(updated) },
  });
});

// PATCH /api/sessions/:id/resume
export const resumeSession = asyncHandler(async (req, res) => {
  const session = await findOwnedSession(req.user._id, req.params.id);
  if (session.status !== 'paused') {
    throw ApiError.conflict('Only a paused session can be resumed');
  }

  const updated = await StudySession.findOneAndUpdate(
    { _id: session._id, user: req.user._id, status: 'paused' },
    { $set: { status: 'active', lastResumedAt: new Date() } },
    { new: true }
  ).populate(TOPIC_POPULATE);

  if (!updated) throw ApiError.conflict('This session was already changed. Please refresh.');

  res.json({
    success: true,
    message: 'Session resumed',
    data: { session: serializeSession(updated) },
  });
});

// PATCH /api/sessions/:id/end   body: { notes? }
// The duration is calculated on the server from the stored timestamps. The
// client never sends a duration for timer sessions.
export const endSession = asyncHandler(async (req, res) => {
  const session = await findOwnedSession(req.user._id, req.params.id);
  if (session.status === 'completed') {
    throw ApiError.conflict('This session has already been completed');
  }

  const now = new Date();
  const elapsed = Math.min(session.currentElapsedSeconds(now), SESSION_LIMITS.maxSeconds);

  if (elapsed < SESSION_LIMITS.minSeconds) {
    throw ApiError.badRequest(
      'Sessions must be at least 1 minute long. Keep studying, or discard this session.'
    );
  }

  const set = {
    status: 'completed',
    isOpen: false,
    endedAt: now,
    durationSeconds: elapsed,
    accumulatedSeconds: elapsed,
    lastResumedAt: null,
  };
  if (req.body.notes !== undefined) set.notes = req.body.notes;

  // Atomic: a double click or retry cannot complete (or reward) a session twice.
  const completed = await StudySession.findOneAndUpdate(
    { _id: session._id, user: req.user._id, status: { $in: ['active', 'paused'] } },
    { $set: set },
    { new: true }
  );
  if (!completed) throw ApiError.conflict('This session has already been completed');

  await LearningTopic.updateOne(
    { _id: completed.topic, user: req.user._id },
    { $max: { lastStudiedAt: now } }
  );

  const rewards = await safeProcessActivity(req.user, completed);
  await completed.populate(TOPIC_POPULATE);

  res.json({
    success: true,
    message: 'Session saved',
    data: { session: serializeSession(completed), rewards },
  });
});

// POST /api/sessions/manual   body: { topic, durationMinutes, date?, notes? }
export const createManualSession = asyncHandler(async (req, res) => {
  const { topic, durationMinutes, notes } = req.body;
  const timezone = req.user.timezone;
  const now = new Date();
  const today = todayKey(timezone);
  const date = req.body.date || today;

  if (date > today) throw invalid('date', 'Date cannot be in the future');
  if (diffDays(date, today) > MAX_BACKDATE_DAYS) {
    throw invalid('date', 'Date cannot be more than a year ago');
  }

  const durationSeconds = Math.round(durationMinutes * 60);
  if (durationSeconds < SESSION_LIMITS.minSeconds || durationSeconds > SESSION_LIMITS.maxSeconds) {
    throw invalid('durationMinutes', 'Duration must be between 1 minute and 12 hours');
  }

  await assertTopicOwned(req.user._id, topic);

  const [dayTotal] = await getDailyTotals(req.user._id, date, date);
  if ((dayTotal?.seconds || 0) + durationSeconds > MAX_SECONDS_PER_DAY) {
    throw invalid('durationMinutes', 'A single day cannot have more than 24 hours of study');
  }

  // Guards against a double-clicked submit creating the same entry twice.
  const duplicate = await StudySession.exists({
    user: req.user._id,
    topic,
    source: 'manual',
    dateKey: date,
    durationSeconds,
    createdAt: { $gte: new Date(now.getTime() - 10000) },
  });
  if (duplicate) throw ApiError.conflict('This session was just saved');

  const dayStart = dateKeyToUtcStart(date, timezone);
  const startedAt =
    date === today
      ? new Date(Math.max(dayStart.getTime(), now.getTime() - durationSeconds * 1000))
      : new Date(dayStart.getTime() + 12 * 60 * 60 * 1000);
  const endedAt = new Date(Math.min(startedAt.getTime() + durationSeconds * 1000, now.getTime()));

  const session = await StudySession.create({
    user: req.user._id,
    topic,
    notes: notes || '',
    source: 'manual',
    status: 'completed',
    startedAt,
    endedAt,
    accumulatedSeconds: durationSeconds,
    durationSeconds,
    dateKey: date,
    startHour: null,
    timezone,
  });

  await LearningTopic.updateOne(
    { _id: topic, user: req.user._id },
    { $max: { lastStudiedAt: endedAt } }
  );

  const rewards = await safeProcessActivity(req.user, session);
  await session.populate(TOPIC_POPULATE);

  res.status(201).json({
    success: true,
    message: 'Study time logged',
    data: { session: serializeSession(session), rewards },
  });
});

// GET /api/sessions?from=&to=&topic=&page=&limit=
// Returns completed sessions (study history), newest first.
export const listSessions = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;

  const filter = { user: req.user._id, status: 'completed' };
  if (req.query.from || req.query.to) {
    filter.dateKey = {};
    if (req.query.from) filter.dateKey.$gte = req.query.from;
    if (req.query.to) filter.dateKey.$lte = req.query.to;
  }
  if (req.query.topic) filter.topic = req.query.topic;

  const [sessions, total, totals] = await Promise.all([
    StudySession.find(filter)
      .sort({ startedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(TOPIC_POPULATE),
    StudySession.countDocuments(filter),
    StudySession.aggregate([
      { $match: { ...filter, user: toObjectId(req.user._id), ...(filter.topic ? { topic: toObjectId(filter.topic) } : {}) } },
      { $group: { _id: null, seconds: { $sum: '$durationSeconds' } } },
    ]),
  ]);

  const totalSeconds = totals[0]?.seconds || 0;

  res.json({
    success: true,
    data: sessions.map(serializeSession),
    meta: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
      totalSeconds,
      totalHours: secondsToHours(totalSeconds),
    },
  });
});

// GET /api/sessions/:id
export const getSession = asyncHandler(async (req, res) => {
  const session = await findOwnedSession(req.user._id, req.params.id);
  res.json({ success: true, data: { session: serializeSession(session) } });
});

// DELETE /api/sessions/:id
// Discards an open session, or removes a saved one from history. XP that was
// already earned is kept (the XP ledger is append-only), but streaks and
// study totals are recalculated from the remaining sessions.
export const deleteSession = asyncHandler(async (req, res) => {
  const session = await StudySession.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!session) throw ApiError.notFound('Study session not found');

  res.json({
    success: true,
    message: session.status === 'completed' ? 'Session deleted' : 'Session discarded',
    data: { id: String(session._id) },
  });
});