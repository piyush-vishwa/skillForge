import LearningTopic from '../models/LearningTopic.js';
import Note from '../models/Note.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { evaluateAchievements } from '../utils/achievementEngine.js';

const TOPIC_POPULATE = { path: 'topic', select: 'name color category' };

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeTags = (tags) => [
  ...new Set(tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean)),
];

const assertTopicOwned = async (userId, topicId) => {
  if (!topicId) return;
  const exists = await LearningTopic.exists({ _id: topicId, user: userId });
  if (!exists) {
    throw new ApiError(422, 'Selected topic does not exist', [
      { field: 'topic', message: 'Selected topic does not exist' },
    ]);
  }
};

const findOwnedNote = async (userId, id) => {
  const note = await Note.findOne({ _id: id, user: userId }).populate(TOPIC_POPULATE);
  if (!note) throw ApiError.notFound('Note not found');
  return note;
};

// GET /api/notes?search=&topic=&tag=&pinned=&page=&limit=
export const listNotes = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;

  const filter = { user: req.user._id };
  if (req.query.topic) filter.topic = req.query.topic;
  if (req.query.tag) filter.tags = req.query.tag.toLowerCase();
  if (req.query.pinned !== undefined) filter.pinned = req.query.pinned === 'true';
  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ title: pattern }, { content: pattern }, { tags: pattern }];
  }

  const [notes, total] = await Promise.all([
    Note.find(filter)
      .sort({ pinned: -1, updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(TOPIC_POPULATE),
    Note.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: notes.map((note) => note.toJSON()),
    meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});

// GET /api/notes/:id
export const getNote = asyncHandler(async (req, res) => {
  const note = await findOwnedNote(req.user._id, req.params.id);
  res.json({ success: true, data: { note: note.toJSON() } });
});

// POST /api/notes
export const createNote = asyncHandler(async (req, res) => {
  const { title, content, pinned, tags } = req.body;
  const topic = req.body.topic || null;

  await assertTopicOwned(req.user._id, topic);

  const note = await Note.create({
    user: req.user._id,
    title,
    content: content || '',
    topic,
    tags: tags ? normalizeTags(tags) : [],
    pinned: pinned === true,
  });
  await note.populate(TOPIC_POPULATE);

  // Writing notes counts toward note-based achievements.
  const newAchievements = await evaluateAchievements(req.user);
  const rewards = newAchievements.length
    ? { xpAwarded: 0, leveledUp: false, newAchievements }
    : null;

  res.status(201).json({
    success: true,
    message: 'Note created',
    data: { note: note.toJSON(), rewards },
  });
});

// PATCH /api/notes/:id
export const updateNote = asyncHandler(async (req, res) => {
  const note = await findOwnedNote(req.user._id, req.params.id);

  if (req.body.topic !== undefined) {
    const topic = req.body.topic || null;
    await assertTopicOwned(req.user._id, topic);
    note.topic = topic;
  }
  if (req.body.title !== undefined) note.title = req.body.title;
  if (req.body.content !== undefined) note.content = req.body.content;
  if (req.body.pinned !== undefined) note.pinned = req.body.pinned;
  if (req.body.tags !== undefined) note.tags = normalizeTags(req.body.tags);

  await note.save();
  await note.populate(TOPIC_POPULATE);

  res.json({ success: true, message: 'Note updated', data: { note: note.toJSON() } });
});

// DELETE /api/notes/:id
export const deleteNote = asyncHandler(async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!note) throw ApiError.notFound('Note not found');

  res.json({ success: true, message: 'Note deleted', data: { id: String(note._id) } });
});