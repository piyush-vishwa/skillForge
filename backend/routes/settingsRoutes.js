import { Router } from 'express';
import { getSettings, updateSettings } from '../controllers/settingsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { updateSettingsRules } from '../validators/settingsValidators.js';

const router = Router();

router.use(protect);

router.get('/', getSettings);
router.patch('/', updateSettingsRules, validate, updateSettings);

export default router;