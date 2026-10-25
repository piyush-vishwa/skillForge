import api, { unwrap } from './api.js';

// Returns { query, total, results: { goals, topics, notes } }.
// Each result is { id, type, title, subtitle, link }.
export const searchAll = async (q) => unwrap(await api.get('/search', { params: { q } }));