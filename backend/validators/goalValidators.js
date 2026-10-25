import { body, query } from 'express-validator';
import { idParam } from '../middleware/validate.js';
import { isValidDateKey } from '../utils/dateUtils.js';

const GOAL_TYPES = ['daily', 'weekly', 'one_time'];
const TARGET_TYPES = ['hours', 'quantity'];
const PRIORITIES = ['low', 'medium', 'high'];

const required = (isCreate) => (chain) => (isCreate ? chain : chain.optional());

const goalFields = (isCreate) => [
  required(isCreate)(body('title'))
    .isString()
    .withMessage('Title is required')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 120 })
    .withMessage('Title must be at most 120 characters'),
  body('description')
    .optional()
    .isString()
    .withMessage('Description must be text')
    .bail()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must be at most 500 characters'),
  body('topic')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid topic'),
  body('category')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 40 })
    .withMessage('Category must be at most 40 characters'),
  body('type').optional().isIn(GOAL_TYPES).withMessage('Type must be daily, weekly or one_time'),
  body('targetType')
    .optional()
    .isIn(TARGET_TYPES)
    .withMessage('Target type must be hours or quantity'),
  required(isCreate)(body('targetValue'))
    .isFloat({ min: 0.25, max: 10000 })
    .withMessage('Target must be a number between 0.25 and 10000')
    .toFloat(),
  body('unit')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Unit must be at most 20 characters'),
  body('currentQuantity')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Current quantity cannot be negative')
    .toFloat(),
  body('startDate')
    .optional({ values: 'falsy' })
    .custom((value) => isValidDateKey(value))
    .withMessage('Start date must be a valid date (YYYY-MM-DD)'),
  body('dueDate')
    .optional({ values: 'falsy' })
    .custom((value) => isValidDateKey(value))
    .withMessage('Due date must be a valid date (YYYY-MM-DD)'),
  body('priority')
    .optional()
    .isIn(PRIORITIES)
    .withMessage('Priority must be low, medium or high'),
];

export const createGoalRules = goalFields(true);

// Completion is only possible through PATCH /goals/:id/complete, so update
// can only switch a goal between active and archived.
export const updateGoalRules = [
  idParam('id'),
  ...goalFields(false),
  body('status')
    .optional()
    .isIn(['active', 'archived'])
    .withMessage('Status can only be set to active or archived here'),
];

export const goalIdRules = [idParam('id')];

export const goalQuantityRules = [
  idParam('id'),
  body('currentQuantity')
    .exists()
    .withMessage('currentQuantity is required')
    .bail()
    .isFloat({ min: 0 })
    .withMessage('Current quantity cannot be negative')
    .toFloat(),
];

export const listGoalsRules = [
  query('status')
    .optional()
    .isIn(['active', 'completed', 'archived'])
    .withMessage('Invalid status filter'),
  query('type').optional().isIn(GOAL_TYPES).withMessage('Invalid type filter'),
  query('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority filter'),
  query('topic').optional().isMongoId().withMessage('Invalid topic filter'),
];