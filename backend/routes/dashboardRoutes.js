import { Router } from 'express';
import { query } from 'express-validator';
import {
  getChart,
  getRecentNotes,
  getRecentTopics,
  getStats,
  getStreak,
  getWeeklyTargets,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

const limitRule = query('limit')
  .optional()
  .isInt({ min: 1, max: 12 })
  .withMessage('limit must be between 1 and 12');

router.get('/stats', getStats);
router.get(
  '/chart',
  query('range').optional().isIn(['week', 'month']).withMessage('range must be week or month'),
  validate,
  getChart
);
router.get('/recent-topics', limitRule, validate, getRecentTopics);
router.get('/recent-notes', limitRule, validate, getRecentNotes);
router.get('/streak', getStreak);
router.get('/weekly-targets', getWeeklyTargets);

export default router;