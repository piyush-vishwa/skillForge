import toast from 'react-hot-toast';

// Display copy for the XP rules. These mirror backend/utils/xp.js, which is the
// source of truth. The frontend never calculates XP, levels or streaks itself.
export const XP_RULES_TEXT = [
  { label: 'Study time', value: '1 XP per minute (max 180 XP per session)' },
  { label: 'Daily bonus', value: '+20 XP once per day, after 10 minutes of study' },
  { label: 'Completing a goal', value: '+100 XP (up to 3 goals per day)' },
  { label: 'Completing a topic', value: '+50 XP (after you have studied it)' },
  { label: 'Streak milestones', value: '3 days +25, 7 days +75, 14 days +150, 30 days +400' },
  { label: 'Levels', value: 'Level N starts at 100 x (N - 1)^2 XP' },
];

export const STREAK_RULE_TEXT = 'A day counts toward your streak after 10 minutes of study.';

// Turns a `rewards` object from the API into human-readable lines.
export const getRewardLines = (rewards) => {
  if (!rewards) return [];
  const lines = [];
  const xp = Number(rewards.xpAwarded) || 0;

  if (xp > 0) lines.push(`+${xp} XP`);
  if (rewards.leveledUp) {
    lines.push(rewards.level ? `Level up! You reached level ${rewards.level}` : 'Level up!');
  }
  (rewards.streakMilestones || []).forEach((days) => {
    lines.push(`${days}-day streak reached`);
  });
  (rewards.newAchievements || []).forEach((badge) => {
    lines.push(`Achievement unlocked: ${badge.title}`);
  });
  if (rewards.capped) lines.push('Daily goal XP limit reached');

  return lines;
};

// Shows toasts only for rewards the backend confirmed.
export const notifyRewards = (rewards) => {
  const lines = getRewardLines(rewards);
  lines.forEach((line, index) => {
    setTimeout(() => {
      if (line.startsWith('Daily goal XP limit')) toast(line, { icon: 'ℹ️' });
      else toast.success(line);
    }, index * 350);
  });
};