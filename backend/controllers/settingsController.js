import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeUser } from './authController.js';

const PREFERENCE_KEYS = ['accent', 'showQuote', 'notificationsEnabled'];

const pickSettings = (user) => ({
  weeklyGoalHours: user.weeklyGoalHours,
  timezone: user.timezone,
  preferences: {
    accent: user.preferences?.accent ?? 'violet',
    showQuote: user.preferences?.showQuote ?? true,
    notificationsEnabled: user.preferences?.notificationsEnabled ?? true,
  },
});

// GET /api/settings
export const getSettings = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: serializeUser(req.user), settings: pickSettings(req.user) },
  });
});

// PATCH /api/settings
// Fields: weeklyGoalHours, timezone, preferences { accent, showQuote,
// notificationsEnabled }. Name and bio are changed through /api/auth/profile.
//
// Changing the timezone affects new activity only. Existing sessions keep the
// study date they were saved with, so past streaks are not rewritten.
export const updateSettings = asyncHandler(async (req, res) => {
  const { weeklyGoalHours, timezone, preferences } = req.body;
  const user = req.user;

  if (weeklyGoalHours !== undefined) user.weeklyGoalHours = weeklyGoalHours;
  if (timezone !== undefined) user.timezone = timezone;

  if (preferences) {
    for (const key of PREFERENCE_KEYS) {
      if (preferences[key] !== undefined) user.set(`preferences.${key}`, preferences[key]);
    }
  }

  await user.save();

  res.json({
    success: true,
    message: 'Settings saved',
    data: { user: serializeUser(user), settings: pickSettings(user) },
  });
});