import { body, query } from 'express-validator';
import { idParam } from '../middleware/validate.js';

const required = (isCreate) => (chain) => (isCreate ? chain : chain.optional());

const topicFields = (isCreate) => [
  required(isCreate)(body('name'))
    .isString()
    .withMessage('Topic name is required')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Topic name is required')
    .isLength({ max: 80 })
    .withMessage('Topic name must be at most 80 characters'),
  body('category')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 40 })
    .withMessage('Category must be at most 40 characters'),
  body('description')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description must be at most 300 characters'),
  body('color')
    .optional()
    .matches(/^#[0-9a-fA-F]{6}$/)
    .withMessage('Color must be a hex value like #8b5cf6'),
  body('progress')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Progress must be a whole number from 0 to 100')
    .toInt(),
];

export const createTopicRules = topicFields(true);

export const updateTopicRules = [idParam('id'), ...topicFields(false)];

export const topicIdRules = [idParam('id')];

export const topicProgressRules = [
  idParam('id'),
  body('progress')
    .exists()
    .withMessage('progress is required')
    .bail()
    .isInt({ min: 0, max: 100 })
    .withMessage('Progress must be a whole number from 0 to 100')
    .toInt(),
];

export const listTopicsRules = [
  query('status')
    .optional()
    .isIn(['not_started', 'in_progress', 'completed'])
    .withMessage('Invalid status filter'),
  query('search')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Search is too long'),
];