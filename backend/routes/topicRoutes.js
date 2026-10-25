import { Router } from 'express';
import { query } from 'express-validator';
import {
  createTopic,
  deleteTopic,
  getTopic,
  listTopics,
  updateTopic,
  updateTopicProgress,
} from '../controllers/topicController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  createTopicRules,
  listTopicsRules,
  topicIdRules,
  topicProgressRules,
  updateTopicRules,
} from '../validators/topicValidators.js';

const router = Router();

router.use(protect);

router.get('/', listTopicsRules, validate, listTopics);
router.post('/', createTopicRules, validate, createTopic);
router.get('/:id', topicIdRules, validate, getTopic);
router.patch('/:id', updateTopicRules, validate, updateTopic);
router.patch('/:id/progress', topicProgressRules, validate, updateTopicProgress);
router.delete(
  '/:id',
  topicIdRules,
  query('force').optional().isBoolean().withMessage('force must be true or false'),
  validate,
  deleteTopic
);

export default router;