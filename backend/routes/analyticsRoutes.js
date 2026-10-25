import { Router } from 'express';
import { query } from 'express-validator';
import {
  getByTopic,
  getGoalStats,
  getMonthly,
  getSummary,
  getWeekly,
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

const rangeRule = query('range')
  .optional()
  .isIn(['7d', '30d', '90d', '365d'])
  .withMessage('range must be one of 7d, 30d, 90d, 365d');

router.get('/summary', rangeRule, validate, getSummary);
router.get('/by-topic', rangeRule, validate, getByTopic);
router.get('/goals', rangeRule, validate, getGoalStats);
router.get(
  '/weekly',
  query('weeks').optional().isInt({ min: 1, max: 26 }).withMessage('weeks must be 1 to 26'),
  validate,
  getWeekly
);
router.get(
  '/monthly',
  query('months').optional().isInt({ min: 1, max: 12 }).withMessage('months must be 1 to 12'),
  validate,
  getMonthly
);

export default router;