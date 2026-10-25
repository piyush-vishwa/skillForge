import api, { cleanParams, unwrap } from './api.js';

// range: '7d' | '30d' | '90d' | '365d'
export const getSummary = async (range = '30d') =>
  unwrap(await api.get('/analytics/summary', { params: { range } }));

export const getByTopic = async (range = '30d') =>
  unwrap(await api.get('/analytics/by-topic', { params: { range } }));

export const getGoalStats = async (range = '30d') =>
  unwrap(await api.get('/analytics/goals', { params: { range } }));

export const getWeekly = async (weeks = 8) =>
  unwrap(await api.get('/analytics/weekly', { params: cleanParams({ weeks }) }));

export const getMonthly = async (months = 6) =>
  unwrap(await api.get('/analytics/monthly', { params: cleanParams({ months }) }));