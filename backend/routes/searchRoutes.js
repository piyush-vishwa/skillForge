import { Router } from 'express';
import { search } from '../controllers/searchController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

// The controller validates q (2 to 80 characters).
router.get('/', search);

export default router;