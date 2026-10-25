import api, { cleanParams, unwrap } from './api.js';

export const getStats = async () => unwrap(await api.get('/dashboard/stats'));

// range: 'week' | 'month'
export const getChart = async (range = 'week') =>
  unwrap(await api.get('/dashboard/chart', { params: { range } }));

export const getRecentTopics = async (limit = 4) =>
  unwrap(await api.get('/dashboard/recent-topics', { params: cleanParams({ limit }) }));

export const getRecentNotes = async (limit = 4) =>
  unwrap(await api.get('/dashboard/recent-notes', { params: cleanParams({ limit }) }));

export const getStreak = async () => unwrap(await api.get('/dashboard/streak'));

// Returns { targets, week }
export const getWeeklyTargets = async () => unwrap(await api.get('/dashboard/weekly-targets'));