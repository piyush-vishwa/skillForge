import { body, query } from 'express-validator';
import { idParam } from '../middleware/validate.js';

const required = (isCreate) => (chain) => (isCreate ? chain : chain.optional());

const noteFields = (isCreate) => [
  required(isCreate)(body('title'))
    .isString()
    .withMessage('Title is required')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 120 })
    .withMessage('Title must be at most 120 characters'),
  body('content')
    .optional()
    .isString()
    .withMessage('Content must be text')
    .bail()
    .trim()
    .isLength({ max: 10000 })
    .withMessage('Content must be at most 10000 characters'),
  body('topic')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid topic'),
  body('tags')
    .optional()
    .isArray({ max: 10 })
    .withMessage('A note can have at most 10 tags'),
  body('tags.*')
    .isString()
    .withMessage('Each tag must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('Each tag must be 1 to 30 characters'),
  body('pinned').optional().isBoolean().withMessage('pinned must be true or false').toBoolean(),
];

export const createNoteRules = noteFields(true);

export const updateNoteRules = [idParam('id'), ...noteFields(false)];

export const noteIdRules = [idParam('id')];

export const listNotesRules = [
  query('search')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search is too long'),
  query('topic').optional().isMongoId().withMessage('Invalid topic filter'),
  query('tag')
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 30 })
    .withMessage('Tag is too long'),
  query('pinned').optional().isBoolean().withMessage('pinned must be true or false'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be 1 or more').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
    .toInt(),
];