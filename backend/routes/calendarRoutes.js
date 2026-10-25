import { Router } from 'express';
import { query } from 'express-validator';
import { getCalendar, getDay } from '../controllers/calendarController.js';
import { protect } from '../middleware/authMiddleware.js';
import { dateRangeQuery, validate } from '../middleware/validate.js';
import { isValidDateKey } from '../utils/dateUtils.js';

const router = Router();

router.use(protect);

router.get('/', dateRangeQuery, validate, getCalendar);
router.get(
  '/day',
  query('date')
    .optional()
    .custom((value) => isValidDateKey(value))
    .withMessage('date must be a valid date (YYYY-MM-DD)'),
  validate,
  getDay
);

export default router;