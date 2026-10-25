import LearningGoal from '../models/LearningGoal.js';
import LearningTopic from '../models/LearningTopic.js';
import XpEvent from '../models/XpEvent.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { todayKey } from '../utils/dateUtils.js';
import { computeProgressForGoals, withProgress } from '../utils/progress.js';
import { XP_EVENT_TYPES } from '../utils/xp.js';
import { awardGoalCompletion, evaluateAchievements } from '../utils/achievementEngine.js';

// Goal completion XP is limited per day, so self-reported goals cannot be
// created and completed in bulk to farm XP.
const GOAL_XP_DAILY_CAP = 3;

const GOAL_FIELDS = [
  'title',
  'description',
  'category',
  'type',
  'targetType',
  'targetValue',
  'unit',
  'currentQuantity',
  'priority',
];

const EDITABLE_WHEN_COMPLETED = ['title', 'description', 'category', 'priority'];

const TOPIC_POPULATE = { path: 'topic', select: 'name color category' };

const pickGoalFields = (body) => {
  const data = {};
  for (const field of GOAL_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  // Empty strings from forms mean "not set".
  if (body.topic !== undefined) data.topic = body.topic || null;
  if (body.dueDate !== undefined) data.dueDate = body.dueDate || null;
  if (body.startDate) data.startDate = body.startDate;
  return data;
};

const invalid = (field, message) => new ApiError(422, message, [{ field, message }]);

// Enforces consistency rules. Works on a plain object or a Mongoose document.
const normalizeGoal = (goal) => {
  if (goal.targetType === 'quantity' && goal.type !== 'one_time') {
    throw invalid('type', 'Quantity goals must be one-time goals');
  }

  if (goal.type !== 'one_time') goal.dueDate = null;
  if (goal.targetType === 'hours') goal.unit = '';

  if (goal.targetType === 'quantity') {
    goal.currentQuantity = Math.min(goal.currentQuantity || 0, goal.targetValue);
  } else {
    goal.currentQuantity = 0;
  }

  const maxHours = { daily: 24, weekly: 168 }[goal.type];
  if (goal.targetType === 'hours' && maxHours && goal.targetValue > maxHours) {
    throw invalid('targetValue', `A ${goal.type} goal cannot be more than ${maxHours} hours`);
  }

  if (goal.dueDate && goal.startDate && goal.dueDate < goal.startDate) {
    throw invalid('dueDate', 'Due date cannot be before the start date');
  }
};

const assertTopicOwned = async (userId, topicId) => {
  if (!topicId) return;
  const exists = await LearningTopic.exists({ _id: topicId, user: userId });
  if (!exists) throw invalid('topic', 'Selected topic does not exist');
};

const findOwnedGoal = async (userId, id) => {
  const goal = await LearningGoal.findOne({ _id: id, user: userId }).populate(TOPIC_POPULATE);
  if (!goal) throw ApiError.notFound('Goal not found');
  return goal;
};

const goalPayload = async (user, goal, rewards = null) => {
  const [withProg] = await withProgress(user._id, [goal], user.timezone);
  return { goal: withProg, rewards };
};

// Compares a submitted value with the stored one (used to lock completed goals).
const valueDiffers = (stored, submitted) => {
  const a = stored === null || stored === undefined ? '' : String(stored);
  const b = submitted === null || submitted === undefined ? '' : String(submitted);
  return a !== b;
};

// GET /api/goals?status=&type=&priority=&topic=
export const listGoals = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  for (const key of ['status', 'type', 'priority', 'topic']) {
    if (req.query[key]) filter[key] = req.query[key];
  }

  const goals = await LearningGoal.find(filter).sort({ createdAt: -1 }).populate(TOPIC_POPULATE);
  const data = await withProgress(req.user._id, goals, req.user.timezone);

  res.json({ success: true, data });
});

// GET /api/goals/:id
export const getGoal = asyncHandler(async (req, res) => {
  const goal = await findOwnedGoal(req.user._id, req.params.id);
  res.json({ success: true, data: await goalPayload(req.user, goal) });
});

// POST /api/goals
export const createGoal = asyncHandler(async (req, res) => {
  const data = pickGoalFields(req.body);

  const draft = {
    type: 'one_time',
    targetType: 'hours',
    priority: 'medium',
    unit: '',
    currentQuantity: 0,
    dueDate: null,
    startDate: todayKey(req.user.timezone),
    ...data,
  };

  normalizeGoal(draft);
  await assertTopicOwned(req.user._id, draft.topic);

  const goal = await LearningGoal.create({ ...draft, user: req.user._id });
  await goal.populate(TOPIC_POPULATE);

  res.status(201).json({
    success: true,
    message: 'Goal created',
    data: await goalPayload(req.user, goal),
  });
});

// PATCH /api/goals/:id
// Completed goals are frozen: only title, description, category and priority
// can change. Completion itself only happens through /complete.
export const updateGoal = asyncHandler(async (req, res) => {
  const goal = await findOwnedGoal(req.user._id, req.params.id);
  const data = pickGoalFields(req.body);

  if (goal.status === 'completed') {
    const lockedChange = Object.keys(data).some((key) => {
      if (EDITABLE_WHEN_COMPLETED.includes(key)) return false;
      return valueDiffers(
        key === 'topic' ? goal.topic?._id : goal[key],
        data[key]
      );
    });
    const statusChange = req.body.status && req.body.status !== 'completed';

    if (lockedChange || statusChange) {
      throw ApiError.conflict(
        'Completed goals can only have their title, description, category and priority edited'
      );
    }

    for (const key of EDITABLE_WHEN_COMPLETED) {
      if (data[key] !== undefined) goal[key] = data[key];
    }
  } else {
    if (data.topic !== undefined) await assertTopicOwned(req.user._id, data.topic);
    goal.set(data);
    if (req.body.status) goal.status = req.body.status;
    normalizeGoal(goal);
  }

  await goal.save();
  await goal.populate(TOPIC_POPULATE);

  res.json({
    success: true,
    message: 'Goal updated',
    data: await goalPayload(req.user, goal),
  });
});

// PATCH /api/goals/:id/quantity   body: { currentQuantity }
// Sets an absolute value, capped at the target. It never adds to the old
// value, so repeated requests cannot inflate progress.
export const updateGoalQuantity = asyncHandler(async (req, res) => {
  const goal = await findOwnedGoal(req.user._id, req.params.id);

  if (goal.targetType !== 'quantity') {
    throw ApiError.badRequest('Only quantity goals can be updated this way. Hour goals use study sessions.');
  }
  if (goal.status !== 'active') {
    throw ApiError.conflict('Only active goals can be updated');
  }

  goal.currentQuantity = Math.min(req.body.currentQuantity, goal.targetValue);
  await goal.save();

  res.json({
    success: true,
    message: 'Progress updated',
    data: await goalPayload(req.user, goal),
  });
});

// PATCH /api/goals/:id/complete
// Only succeeds when the target has really been reached. Freezes the final
// progress value so later weeks or days cannot change it.
export const completeGoal = asyncHandler(async (req, res) => {
  const goal = await findOwnedGoal(req.user._id, req.params.id);

  if (goal.status === 'completed') throw ApiError.conflict('This goal is already completed');
  if (goal.status === 'archived') {
    throw ApiError.conflict('Restore this goal before completing it');
  }

  const progressMap = await computeProgressForGoals(req.user._id, [goal], req.user.timezone);
  const progress = progressMap.get(String(goal._id));

  if (!progress.isTargetMet) {
    throw ApiError.badRequest(
      `Target not reached yet: ${progress.current} of ${progress.target} ${progress.unit}`.trim()
    );
  }

  // Atomic status switch: a double click cannot complete the goal twice.
  const completed = await LearningGoal.findOneAndUpdate(
    { _id: goal._id, user: req.user._id, status: 'active' },
    { $set: { status: 'completed', completedAt: new Date(), completedValue: progress.current } },
    { new: true }
  ).populate(TOPIC_POPULATE);

  if (!completed) throw ApiError.conflict('This goal is already completed');

  const today = todayKey(req.user.timezone);
  const awardedToday = await XpEvent.countDocuments({
    user: req.user._id,
    type: XP_EVENT_TYPES.GOAL,
    dateKey: today,
  });

  let rewards;
  if (awardedToday < GOAL_XP_DAILY_CAP) {
    rewards = await awardGoalCompletion(req.user, completed);
  } else {
    rewards = {
      xpAwarded: 0,
      leveledUp: false,
      newAchievements: await evaluateAchievements(req.user),
      capped: true,
    };
  }

  res.json({
    success: true,
    message: 'Goal completed',
    data: await goalPayload(req.user, completed, rewards),
  });
});

// DELETE /api/goals/:id
export const deleteGoal = asyncHandler(async (req, res) => {
  const goal = await LearningGoal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!goal) throw ApiError.notFound('Goal not found');

  res.json({ success: true, message: 'Goal deleted', data: { id: String(goal._id) } });
});