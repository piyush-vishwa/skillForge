import { Router } from 'express';
import {
  createManualSession,
  deleteSession,
  endSession,
  getActiveSession,
  getSession,
  listSessions,
  pauseSession,
  resumeSession,
  startSession,
} from '../controllers/sessionController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  endSessionRules,
  listSessionsRules,
  manualSessionRules,
  sessionIdRules,
  startSessionRules,
} from '../validators/sessionValidators.js';

const router = Router();

router.use(protect);

// Fixed paths must come before '/:id' so they are not read as ids.
router.get('/active', getActiveSession);
router.post('/start', startSessionRules, validate, startSession);
router.post('/manual', manualSessionRules, validate, createManualSession);

router.get('/', listSessionsRules, validate, listSessions);
router.get('/:id', sessionIdRules, validate, getSession);
router.patch('/:id/pause', sessionIdRules, validate, pauseSession);
router.patch('/:id/resume', sessionIdRules, validate, resumeSession);
router.patch('/:id/end', endSessionRules, validate, endSession);
router.delete('/:id', sessionIdRules, validate, deleteSession);

export default router;