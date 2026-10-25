import api, { cleanParams, unwrap } from './api.js';

// from / to are date keys (YYYY-MM-DD). Returns { from, to, today, days, totals }.
export const getCalendar = async ({ from, to } = {}) =>
  unwrap(await api.get('/calendar', { params: cleanParams({ from, to }) }));

// Returns the sessions, goals and notes for one day.
export const getDay = async (date) =>
  unwrap(await api.get('/calendar/day', { params: cleanParams({ date }) }));