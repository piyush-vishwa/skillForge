import { Router } from 'express';
import authRoutes from './authRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import goalRoutes from './goalRoutes.js';
import sessionRoutes from './sessionRoutes.js';
import topicRoutes from './topicRoutes.js';
import noteRoutes from './noteRoutes.js';
import achievementRoutes from './achievementRoutes.js';
import calendarRoutes from './calendarRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import searchRoutes from './searchRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/goals', goalRoutes);
router.use('/sessions', sessionRoutes);
router.use('/topics', topicRoutes);
router.use('/notes', noteRoutes);
router.use('/achievements', achievementRoutes);
router.use('/calendar', calendarRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/settings', settingsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/search', searchRoutes);

export default router;