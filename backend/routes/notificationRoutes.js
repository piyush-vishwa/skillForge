import { Router } from 'express';
import { query } from 'express-validator';
import {
  deleteNotification,
  listNotifications,
  markAllRead,
  markRead,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { idParam, validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get(
  '/',
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be 1 to 50'),
  query('unread').optional().isBoolean().withMessage('unread must be true or false'),
  validate,
  listNotifications
);

// Must be registered before '/:id/read'.
router.patch('/read-all', markAllRead);
router.patch('/:id/read', idParam('id'), validate, markRead);
router.delete('/:id', idParam('id'), validate, deleteNotification);

export default router;