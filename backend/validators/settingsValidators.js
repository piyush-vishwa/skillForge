import { body } from 'express-validator';
import { isValidTimezone } from '../utils/dateUtils.js';

// PATCH /api/settings
// Fields: weeklyGoalHours, timezone, and preferences { accent, showQuote,
// notificationsEnabled }. Name and bio belong to the profile endpoint.
export const updateSettingsRules = [
  body('weeklyGoalHours')
    .optional()
    .isFloat({ min: 1, max: 100 })
    .withMessage('Weekly goal must be between 1 and 100 hours')
    .toFloat(),
  body('timezone')
    .optional()
    .custom((value) => isValidTimezone(value))
    .withMessage('Please choose a valid timezone'),
  body('preferences').optional().isObject().withMessage('preferences must be an object'),
  body('preferences.accent')
    .optional()
    .isIn(['violet', 'blue', 'emerald', 'orange'])
    .withMessage('Invalid accent color'),
  body('preferences.showQuote')
    .optional()
    .isBoolean()
    .withMessage('showQuote must be true or false')
    .toBoolean(),
  body('preferences.notificationsEnabled')
    .optional()
    .isBoolean()
    .withMessage('notificationsEnabled must be true or false')
    .toBoolean(),
];