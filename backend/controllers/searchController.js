import LearningGoal from '../models/LearningGoal.js';
import LearningTopic from '../models/LearningTopic.js';
import Note from '../models/Note.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const LIMIT_PER_TYPE = 5;
const GOAL_TYPE_LABELS = { daily: 'Daily', weekly: 'Weekly', one_time: 'One-time' };

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const snippet = (text, length = 80) => {
  const value = (text || '').replace(/\s+/g, ' ').trim();
  return value.length > length ? `${value.slice(0, length).trimEnd()}...` : value;
};

// GET /api/search?q=react
// One request searches the signed-in user's goals, topics and notes. The
// frontend opens `link` with `?focus=<id>` to highlight the item.
export const search = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2 || q.length > 80) {
    throw new ApiError(422, 'Search must be 2 to 80 characters', [
      { field: 'q', message: 'Search must be 2 to 80 characters' },
    ]);
  }

  const pattern = new RegExp(escapeRegex(q), 'i');
  const userId = req.user._id;

  const [goals, topics, notes] = await Promise.all([
    LearningGoal.find({
      user: userId,
      $or: [{ title: pattern }, { description: pattern }, { category: pattern }],
    })
      .sort({ updatedAt: -1 })
      .limit(LIMIT_PER_TYPE),
    LearningTopic.find({
      user: userId,
      $or: [{ name: pattern }, { category: pattern }, { description: pattern }],
    })
      .sort({ updatedAt: -1 })
      .limit(LIMIT_PER_TYPE),
    Note.find({
      user: userId,
      $or: [{ title: pattern }, { content: pattern }, { tags: pattern }],
    })
      .sort({ updatedAt: -1 })
      .limit(LIMIT_PER_TYPE)
      .populate({ path: 'topic', select: 'name' }),
  ]);

  const results = {
    goals: goals.map((goal) => ({
      id: String(goal._id),
      type: 'goal',
      title: goal.title,
      subtitle: `${GOAL_TYPE_LABELS[goal.type] || 'Goal'} goal · ${goal.status}`,
      link: '/goals',
    })),
    topics: topics.map((topic) => ({
      id: String(topic._id),
      type: 'topic',
      title: topic.name,
      subtitle: `${topic.category || 'General'} · ${topic.progress}%`,
      link: '/progress',
    })),
    notes: notes.map((note) => ({
      id: String(note._id),
      type: 'note',
      title: note.title,
      subtitle: note.topic ? note.topic.name : snippet(note.content) || 'Note',
      link: '/notes',
    })),
  };

  res.json({
    success: true,
    data: {
      query: q,
      total: results.goals.length + results.topics.length + results.notes.length,
      results,
    },
  });
});