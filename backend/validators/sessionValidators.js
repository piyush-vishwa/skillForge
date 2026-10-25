import { body, query } from 'express-validator';
import { dateRangeQuery, idParam } from '../middleware/validate.js';
import { isValidDateKey } from '../utils/dateUtils.js';

const notesRule = () =>
  body('notes')
    .optional()
    .isString()
    .withMessage('Notes must be text')
    .bail()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be at most 500 characters');

export const startSessionRules = [
  body('topic').isMongoId().withMessage('Please choose a valid topic'),
  notesRule(),
];

export const sessionIdRules = [idParam('id')];

export const endSessionRules = [idParam('id'), notesRule()];

// Manual entry for study done away from the timer. The controller also
// rejects dates in the future and enforces the 1 minute to 12 hour range.
export const manualSessionRules = [
  body('topic').isMongoId().withMessage('Please choose a valid topic'),
  body('durationMinutes')
    .isFloat({ min: 1, max: 720 })
    .withMessage('Duration must be between 1 minute and 12 hours')
    .toFloat(),
  body('date')
    .optional({ values: 'falsy' })
    .custom((value) => isValidDateKey(value))
    .withMessage('Date must be a valid date (YYYY-MM-DD)'),
  notesRule(),
];

export const listSessionsRules = [
  ...dateRangeQuery,
  query('topic').optional().isMongoId().withMessage('Invalid topic filter'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be 1 or more').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
    .toInt(),
];