import api, { cleanParams, unwrap, unwrapWithMeta } from './api.js';

// Returns { session } where session is null when nothing is open.
export const getActiveSession = async () => unwrap(await api.get('/sessions/active'));

export const startSession = async ({ topic, notes }) =>
  unwrap(await api.post('/sessions/start', { topic, notes }));

export const pauseSession = async (id) => unwrap(await api.patch(`/sessions/${id}/pause`));

export const resumeSession = async (id) => unwrap(await api.patch(`/sessions/${id}/resume`));

// Duration is calculated by the server. Returns { session, rewards }.
export const endSession = async (id, notes) =>
  unwrap(await api.patch(`/sessions/${id}/end`, notes !== undefined ? { notes } : {}));

// payload: { topic, durationMinutes, date?, notes? }. Returns { session, rewards }.
export const createManualSession = async (payload) =>
  unwrap(await api.post('/sessions/manual', payload));

// Returns { items, meta } with meta: { page, limit, total, pages, totalSeconds, totalHours }
export const listSessions = async (params = {}) =>
  unwrapWithMeta(await api.get('/sessions', { params: cleanParams(params) }));

export const getSession = async (id) => unwrap(await api.get(`/sessions/${id}`));

// Discards an open session or removes a saved one from history.
export const deleteSession = async (id) => unwrap(await api.delete(`/sessions/${id}`));