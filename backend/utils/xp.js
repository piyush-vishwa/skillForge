// XP and level rules (single source of truth for the backend).
//
// Study sessions
//   - Minimum session length: 1 minute. Maximum: 12 hours.
//   - 1 XP per full minute studied, capped at 180 XP per session.
// Study days
//   - A day "qualifies" for streaks when total study time that day is at
//     least QUALIFYING_DAY_MINUTES.
//   - First qualifying session of a day earns a one-time daily bonus.
// Goals / topics
//   - Completing a goal: 100 XP. Completing a topic (100%): 50 XP.
// Streak milestones (once per streak run)
//   - 3 days: 25 XP, 7: 75, 14: 150, 30: 400.
//
// Duplicate prevention: every reward is stored in the XpEvent ledger with a
// unique key (see the xpKeys helpers), so the same event can never pay twice.
//
// Level formula
//   - XP needed to reach level L = 100 * (L - 1)^2
//     (L1 = 0, L2 = 100, L3 = 400, L4 = 900, L5 = 1600 ...)
//   - level = floor(sqrt(totalXp / 100)) + 1

export const SESSION_LIMITS = {
  minSeconds: 60,
  maxSeconds: 12 * 60 * 60,
};

export const QUALIFYING_DAY_MINUTES = 10;

export const XP_RULES = {
  perStudyMinute: 1,
  maxPerSession: 180,
  dailyBonus: 20,
  goalCompleted: 100,
  topicCompleted: 50,
};

export const STREAK_MILESTONES = [
  { days: 3, xp: 25 },
  { days: 7, xp: 75 },
  { days: 14, xp: 150 },
  { days: 30, xp: 400 },
];

export const XP_EVENT_TYPES = {
  SESSION: 'session',
  DAILY_BONUS: 'daily_bonus',
  GOAL: 'goal',
  TOPIC: 'topic',
  STREAK: 'streak',
};

// Unique idempotency keys for the XpEvent ledger.
export const xpKeys = {
  session: (sessionId) => `session:${sessionId}`,
  dailyBonus: (dateKey) => `daily:${dateKey}`,
  goal: (goalId) => `goal:${goalId}`,
  topic: (topicId) => `topic:${topicId}`,
  streak: (days, streakStartKey) => `streak:${days}:${streakStartKey}`,
};

export const calcSessionXp = (durationSeconds) => {
  const minutes = Math.floor(durationSeconds / 60);
  return Math.min(minutes * XP_RULES.perStudyMinute, XP_RULES.maxPerSession);
};

export const xpForLevel = (level) => {
  const l = Math.max(1, Math.floor(level));
  return 100 * (l - 1) * (l - 1);
};

export const levelFromXp = (totalXp) => {
  const xp = Math.max(0, Number(totalXp) || 0);
  return Math.floor(Math.sqrt(xp / 100)) + 1;
};

const LEVEL_TITLES = [
  'Beginner',
  'Learner',
  'Explorer',
  'Practitioner',
  'Builder',
  'Specialist',
  'Expert',
  'Master',
];

export const getLevelTitle = (level) =>
  LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

export const getLevelProgress = (totalXp) => {
  const xp = Math.max(0, Number(totalXp) || 0);
  const level = levelFromXp(xp);
  const levelStartXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const xpIntoLevel = xp - levelStartXp;
  const xpNeeded = nextLevelXp - levelStartXp;
  return {
    totalXp: xp,
    level,
    title: getLevelTitle(level),
    levelStartXp,
    nextLevelXp,
    xpIntoLevel,
    xpNeeded,
    percent: Math.min(100, Math.round((xpIntoLevel / xpNeeded) * 100)),
  };
};