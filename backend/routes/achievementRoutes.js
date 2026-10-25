import { Router } from 'express';
import {
  evaluate,
  listAchievements,
  listUnlocked,
} from '../controllers/achievementController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', listAchievements);
router.get('/unlocked', listUnlocked);
router.post('/evaluate', evaluate);

export default router;