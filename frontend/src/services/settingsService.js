import api, { unwrap } from './api.js';

// Both return { user, settings }.
export const getSettings = async () => unwrap(await api.get('/settings'));

// payload: { weeklyGoalHours?, timezone?, preferences?: { accent?, showQuote?, notificationsEnabled? } }
export const updateSettings = async (payload) => unwrap(await api.patch('/settings', payload));