import { Router } from 'express';
import {
  changePassword,
  getMe,
  login,
  logout,
  refresh,
  register,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter, refreshLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordRules,
  loginRules,
  registerRules,
  updateProfileRules,
} from '../validators/authValidators.js';

const router = Router();

// Public. refresh and logout rely on the HttpOnly cookie, not the access token.
router.post('/register', authLimiter, registerRules, validate, register);
router.post('/login', authLimiter, loginRules, validate, login);
router.post('/refresh', refreshLimiter, refresh);
router.post('/logout', logout);

// Protected
router.get('/me', protect, getMe);
router.patch('/profile', protect, updateProfileRules, validate, updateProfile);
router.post('/change-password', protect, authLimiter, changePasswordRules, validate, changePassword);

export default router;