import api, { cleanParams, unwrap } from './api.js';

// list returns an array of goals, each with a computed `progress` object.
export const listGoals = async (params = {}) =>
  unwrap(await api.get('/goals', { params: cleanParams(params) }));

// get / create / update / updateQuantity / complete return { goal, rewards? }.
export const getGoal = async (id) => unwrap(await api.get(`/goals/${id}`));

export const createGoal = async (payload) => unwrap(await api.post('/goals', payload));

export const updateGoal = async (id, payload) => unwrap(await api.patch(`/goals/${id}`, payload));

export const updateGoalQuantity = async (id, currentQuantity) =>
  unwrap(await api.patch(`/goals/${id}/quantity`, { currentQuantity }));

export const completeGoal = async (id) => unwrap(await api.patch(`/goals/${id}/complete`));

export const deleteGoal = async (id) => unwrap(await api.delete(`/goals/${id}`));