// ============================================================================
// DEMO DATA - OPTIONAL. Creates a clearly labelled demo account so you can see
// the dashboard populated. Do not use in production.
//   Email:    demo@skillforge.dev
//   Password: Demo1234
// Re-running replaces ONLY this demo account's data.
// ============================================================================
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import LearningTopic from '../models/LearningTopic.js';
import LearningGoal from '../models/LearningGoal.js';
import StudySession from '../models/StudySession.js';
import Note from '../models/Note.js';
import Achievement from '../models/Achievement.js';
import UserAchievement from '../models/UserAchievement.js';
import Notification from '../models/Notification.js';
import XpEvent from '../models/XpEvent.js';
import { achievementDefinitions } from './achievementDefinitions.js';
import { addDaysToKey, dateKeyToUtcStart, todayKey } from '../utils/dateUtils.js';
import { processStudyActivity } from '../utils/achievementEngine.js';

const DEMO_EMAIL = 'demo@skillforge.dev';
const DEMO_PASSWORD = 'Demo1234';

// Minutes studied, from 9 days ago (index 0) to today (index 9). 0 = no study.
const MINUTES_BY_DAY = [45, 60, 30, 90, 0, 50, 75, 40, 65, 55];

const run = async () => {
  await connectDB();

  // Make sure the badge definitions exist.
  for (const definition of achievementDefinitions) {
    await Achievement.updateOne(
      { key: definition.key },
      { $set: { ...definition, isActive: true } },
      { upsert: true }
    );
  }

  // Remove a previous demo account and its data.
  const existing = await User.findOne({ email: DEMO_EMAIL });
  if (existing) {
    const filter = { user: existing._id };
    await Promise.all([
      StudySession.deleteMany(filter),
      Note.deleteMany(filter),
      LearningGoal.deleteMany(filter),
      LearningTopic.deleteMany(filter),
      UserAchievement.deleteMany(filter),
      Notification.deleteMany(filter),
      XpEvent.deleteMany(filter),
    ]);
    await User.deleteOne({ _id: existing._id });
  }

  const user = await User.create({
    name: 'Demo User',
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    bio: 'DEMO DATA - created by npm run seed:demo',
    timezone: env.defaultTimezone,
    weeklyGoalHours: 10,
  });

  const topicData = [
    { name: 'React.js', category: 'Frontend', color: '#8b5cf6', progress: 80 },
    { name: 'Node.js', category: 'Backend', color: '#22c55e', progress: 60 },
    { name: 'MongoDB', category: 'Database', color: '#3b82f6', progress: 45 },
    { name: 'JavaScript', category: 'Language', color: '#f59e0b', progress: 90 },
    { name: 'DSA Practice', category: 'Computer Science', color: '#ec4899', progress: 30 },
    { name: 'System Design', category: 'Architecture', color: '#06b6d4', progress: 15 },
  ];
  const topics = [];
  for (const data of topicData) {
    topics.push(await LearningTopic.create({ ...data, user: user._id }));
  }

  // Study sessions (logged as manual entries, so they are honest demo data).
  const timezone = user.timezone;
  const today = todayKey(timezone);
  const sessions = [];

  MINUTES_BY_DAY.forEach((minutes, index) => {
    if (minutes === 0) return;
    const dateKey = addDaysToKey(today, index - (MINUTES_BY_DAY.length - 1));
    const durationSeconds = minutes * 60;
    const startedAt = new Date(dateKeyToUtcStart(dateKey, timezone).getTime() + 10 * 3600 * 1000);
    sessions.push({
      user: user._id,
      topic: topics[index % topics.length]._id,
      notes: 'Demo session',
      source: 'manual',
      status: 'completed',
      startedAt,
      endedAt: new Date(startedAt.getTime() + durationSeconds * 1000),
      accumulatedSeconds: durationSeconds,
      durationSeconds,
      dateKey,
      startHour: null,
      timezone,
    });
  });

  // Oldest first, so streaks and XP are built up in the right order.
  for (const data of sessions) {
    const session = await StudySession.create(data);
    await LearningTopic.updateOne({ _id: session.topic }, { $max: { lastStudiedAt: session.endedAt } });
    await processStudyActivity(user, session);
  }

  const reactTopic = topics[0];
  await LearningGoal.create([
    {
      user: user._id,
      title: 'React.js this week',
      topic: reactTopic._id,
      type: 'weekly',
      targetType: 'hours',
      targetValue: 8,
      startDate: today,
      priority: 'high',
    },
    {
      user: user._id,
      title: 'Study every day',
      type: 'daily',
      targetType: 'hours',
      targetValue: 1,
      startDate: today,
      priority: 'medium',
    },
    {
      user: user._id,
      title: 'Finish 5 Node.js chapters',
      topic: topics[1]._id,
      type: 'one_time',
      targetType: 'quantity',
      targetValue: 5,
      unit: 'chapters',
      currentQuantity: 2,
      startDate: addDaysToKey(today, -7),
      dueDate: addDaysToKey(today, 14),
      priority: 'medium',
    },
  ]);

  await Note.create([
    {
      user: user._id,
      title: 'useEffect cleanup',
      content: 'Return a cleanup function to cancel subscriptions and timers.',
      topic: reactTopic._id,
      tags: ['hooks'],
      pinned: true,
    },
    {
      user: user._id,
      title: 'Express middleware order',
      content: 'Error-handling middleware must be registered after all routes.',
      topic: topics[1]._id,
      tags: ['express'],
    },
    {
      user: user._id,
      title: 'Indexes in MongoDB',
      content: 'A compound index follows the ESR rule: equality, sort, range.',
      topic: topics[2]._id,
      tags: ['performance'],
    },
  ]);

  const fresh = await User.findById(user._id);
  console.log('[seed] Demo data created (DEMO DATA, not real activity).');
  console.log(`[seed] Sign in with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`[seed] Demo user XP: ${fresh.totalXp}`);
  await disconnectDB();
};

run().catch(async (error) => {
  console.error('[seed] Failed:', error);
  await disconnectDB().catch(() => {});
  process.exit(1);
});