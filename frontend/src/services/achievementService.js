import api, { unwrap, unwrapWithMeta } from './api.js';

// Every active badge with unlocked, unlockedAt and progress.
// Returns { items, meta: { unlocked, total } }.
export const listAchievements = async () => unwrapWithMeta(await api.get('/achievements'));

// Only the unlocked badges. Returns { items, meta: { unlocked } }.
export const listUnlocked = async () => unwrapWithMeta(await api.get('/achievements/unlocked'));

// Checks real activity and unlocks earned badges. Returns { newAchievements }.
export const evaluateAchievements = async () => unwrap(await api.post('/achievements/evaluate'));