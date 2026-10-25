import api, { cleanParams, unwrap, unwrapWithMeta } from './api.js';

// Returns { items, meta: { unreadCount, enabled } }.
export const listNotifications = async (params = {}) =>
  unwrapWithMeta(await api.get('/notifications', { params: cleanParams(params) }));

export const markAllRead = async () => unwrap(await api.patch('/notifications/read-all'));

export const markRead = async (id) => unwrap(await api.patch(`/notifications/${id}/read`));

export const deleteNotification = async (id) => unwrap(await api.delete(`/notifications/${id}`));