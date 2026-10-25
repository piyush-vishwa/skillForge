import api, { cleanParams, unwrap } from './api.js';

// list returns an array of topics with studyHours, studySeconds and sessionsCount.
export const listTopics = async (params = {}) =>
  unwrap(await api.get('/topics', { params: cleanParams(params) }));

// get / create / update / updateProgress return { topic, rewards? }.
export const getTopic = async (id) => unwrap(await api.get(`/topics/${id}`));

export const createTopic = async (payload) => unwrap(await api.post('/topics', payload));

export const updateTopic = async (id, payload) => unwrap(await api.patch(`/topics/${id}`, payload));

// Sets an absolute progress value from 0 to 100.
export const updateTopicProgress = async (id, progress) =>
  unwrap(await api.patch(`/topics/${id}/progress`, { progress }));

// A topic with study sessions returns HTTP 409 unless force is true. With
// force, its sessions are deleted too (XP already earned is kept).
export const deleteTopic = async (id, force = false) =>
  unwrap(await api.delete(`/topics/${id}`, { params: force ? { force: true } : undefined }));