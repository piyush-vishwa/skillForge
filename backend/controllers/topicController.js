import LearningTopic from '../models/LearningTopic.js';
import LearningGoal from '../models/LearningGoal.js';
import StudySession from '../models/StudySession.js';
import Note from '../models/Note.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { secondsToHours, toObjectId } from '../utils/progress.js';
import { awardTopicCompletion, evaluateAchievements } from '../utils/achievementEngine.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const TOPIC_FIELDS = ['name', 'category', 'description', 'color', 'progress'];

const pickTopicFields = (body) => {
  const data = {};
  for (const field of TOPIC_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
};

// Study totals per topic, from completed sessions only.
const getTopicStats = async (userId) => {
  const rows = await StudySession.aggregate([
    { $match: { user: toObjectId(userId), status: 'completed' } },
    {
      $group: {
        _id: '$topic',
        seconds: { $sum: '$durationSeconds' },
        sessions: { $sum: 1 },
        lastDateKey: { $max: '$dateKey' },
      },
    },
  ]);
  return new Map(rows.map((row) => [String(row._id), row]));
};

const serializeTopic = (topic, statsMap) => {
  const stats = statsMap.get(String(topic._id));
  return {
    ...topic.toJSON(),
    studySeconds: stats ? stats.seconds : 0,
    studyHours: stats ? secondsToHours(stats.seconds) : 0,
    sessionsCount: stats ? stats.sessions : 0,
    lastStudiedDate: stats ? stats.lastDateKey : null,
  };
};

// Topic completion XP is only paid when the user has actually studied the
// topic (at least one completed session). It is paid once per topic.
const rewardTopicCompletion = async (user, topic) => {
  const studied = await StudySession.exists({
    user: user._id,
    topic: topic._id,
    status: 'completed',
  });

  if (!studied) {
    const newAchievements = await evaluateAchievements(user);
    return { xpAwarded: 0, leveledUp: false, newAchievements };
  }
  return awardTopicCompletion(user, topic);
};

const findOwnedTopic = async (userId, id) => {
  const topic = await LearningTopic.findOne({ _id: id, user: userId });
  if (!topic) throw ApiError.notFound('Topic not found');
  return topic;
};

const topicResponse = async (userId, topic, rewards = null) => {
  const stats = await getTopicStats(userId);
  return { topic: serializeTopic(topic, stats), rewards };
};

// GET /api/topics?status=&search=
export const listTopics = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: pattern }, { category: pattern }, { description: pattern }];
  }

  const [topics, stats] = await Promise.all([
    LearningTopic.find(filter).sort({ updatedAt: -1 }),
    getTopicStats(req.user._id),
  ]);

  res.json({ success: true, data: topics.map((topic) => serializeTopic(topic, stats)) });
});

// GET /api/topics/:id
export const getTopic = asyncHandler(async (req, res) => {
  const topic = await findOwnedTopic(req.user._id, req.params.id);
  res.json({ success: true, data: await topicResponse(req.user._id, topic) });
});

// POST /api/topics
export const createTopic = asyncHandler(async (req, res) => {
  const topic = await LearningTopic.create({
    ...pickTopicFields(req.body),
    user: req.user._id,
  });

  const rewards = topic.status === 'completed' ? await rewardTopicCompletion(req.user, topic) : null;

  res.status(201).json({
    success: true,
    message: 'Topic created',
    data: await topicResponse(req.user._id, topic, rewards),
  });
});

// PATCH /api/topics/:id
export const updateTopic = asyncHandler(async (req, res) => {
  const topic = await findOwnedTopic(req.user._id, req.params.id);
  const wasCompleted = topic.status === 'completed';

  topic.set(pickTopicFields(req.body));
  await topic.save();

  const rewards =
    topic.status === 'completed' && !wasCompleted
      ? await rewardTopicCompletion(req.user, topic)
      : null;

  res.json({
    success: true,
    message: 'Topic updated',
    data: await topicResponse(req.user._id, topic, rewards),
  });
});

// PATCH /api/topics/:id/progress   body: { progress: 0..100 }
// Sets an absolute value (it never adds), so repeated requests cannot inflate it.
export const updateTopicProgress = asyncHandler(async (req, res) => {
  const topic = await findOwnedTopic(req.user._id, req.params.id);
  const wasCompleted = topic.status === 'completed';

  topic.progress = req.body.progress;
  await topic.save();

  const rewards =
    topic.status === 'completed' && !wasCompleted
      ? await rewardTopicCompletion(req.user, topic)
      : null;

  res.json({
    success: true,
    message: 'Progress updated',
    data: await topicResponse(req.user._id, topic, rewards),
  });
});

// DELETE /api/topics/:id[?force=true]
// A topic with saved study sessions is protected, because deleting it would
// erase study history. The client must confirm with ?force=true, which also
// deletes those sessions. XP already earned is kept.
export const deleteTopic = asyncHandler(async (req, res) => {
  const topic = await findOwnedTopic(req.user._id, req.params.id);
  const force = req.query.force === 'true';

  const sessionsCount = await StudySession.countDocuments({
    user: req.user._id,
    topic: topic._id,
  });

  if (sessionsCount > 0 && !force) {
    throw ApiError.conflict(
      `This topic has ${sessionsCount} study session${sessionsCount === 1 ? '' : 's'}. ` +
        'Deleting it will also delete that study history.'
    );
  }

  if (sessionsCount > 0) {
    await StudySession.deleteMany({ user: req.user._id, topic: topic._id });
  }

  // Notes keep existing but lose the topic link.
  await Note.updateMany({ user: req.user._id, topic: topic._id }, { $set: { topic: null } });
  // Active goals tied to the topic can no longer be measured, so archive them.
  await LearningGoal.updateMany(
    { user: req.user._id, topic: topic._id, status: 'active' },
    { $set: { status: 'archived', topic: null } }
  );
  await LearningGoal.updateMany(
    { user: req.user._id, topic: topic._id },
    { $set: { topic: null } }
  );

  await topic.deleteOne();

  res.json({
    success: true,
    message: 'Topic deleted',
    data: { id: String(topic._id), deletedSessions: sessionsCount },
  });
});