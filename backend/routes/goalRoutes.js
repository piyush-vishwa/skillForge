import { Router } from 'express';
import {
  completeGoal,
  createGoal,
  deleteGoal,
  getGoal,
  listGoals,
  updateGoal,
  updateGoalQuantity,
} from '../controllers/goalController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  createGoalRules,
  goalIdRules,
  goalQuantityRules,
  listGoalsRules,
  updateGoalRules,
} from '../validators/goalValidators.js';

const router = Router();

router.use(protect);

router.get('/', listGoalsRules, validate, listGoals);
router.post('/', createGoalRules, validate, createGoal);
router.get('/:id', goalIdRules, validate, getGoal);
router.patch('/:id', updateGoalRules, validate, updateGoal);
router.patch('/:id/quantity', goalQuantityRules, validate, updateGoalQuantity);
router.patch('/:id/complete', goalIdRules, validate, completeGoal);
router.delete('/:id', goalIdRules, validate, deleteGoal);

export default router;