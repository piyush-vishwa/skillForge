import api, { cleanParams, unwrap, unwrapWithMeta } from './api.js';

// Returns { items, meta } with meta: { page, limit, total, pages }
export const listNotes = async (params = {}) =>
  unwrapWithMeta(await api.get('/notes', { params: cleanParams(params) }));

// get / create / update return { note, rewards? }.
export const getNote = async (id) => unwrap(await api.get(`/notes/${id}`));

export const createNote = async (payload) => unwrap(await api.post('/notes', payload));

export const updateNote = async (id, payload) => unwrap(await api.patch(`/notes/${id}`, payload));

export const deleteNote = async (id) => unwrap(await api.delete(`/notes/${id}`));