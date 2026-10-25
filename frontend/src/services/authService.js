import api, { setAccessToken, unwrap } from './api.js';
import { detectTimezone } from '../utils/dates.js';

// Every call returns the API `data` object. Login, register and
// changePassword return { user, accessToken } and store the access token.

export const register = async ({ name, email, password }) => {
  const res = await api.post('/auth/register', {
    name,
    email,
    password,
    timezone: detectTimezone(),
  });
  const data = unwrap(res);
  setAccessToken(data.accessToken);
  return data;
};

export const login = async ({ email, password }) => {
  const res = await api.post('/auth/login', { email, password });
  const data = unwrap(res);
  setAccessToken(data.accessToken);
  return data;
};

export const logout = async () => {
  try {
    await api.post('/auth/logout');
  } finally {
    setAccessToken(null);
  }
};

export const getMe = async () => unwrap(await api.get('/auth/me'));

export const updateProfile = async ({ name, bio }) =>
  unwrap(await api.patch('/auth/profile', { name, bio }));

export const changePassword = async ({ currentPassword, newPassword }) => {
  const res = await api.post('/auth/change-password', { currentPassword, newPassword });
  const data = unwrap(res);
  setAccessToken(data.accessToken);
  return data;
};