import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// The access token is kept in memory only (never in localStorage). The refresh
// token lives in an HttpOnly cookie that JavaScript cannot read.
let accessToken = null;
let authFailureHandler = null;

export const setAccessToken = (token) => {
  accessToken = token || null;
};

export const getAccessToken = () => accessToken;

// AuthContext registers a function that clears the user when a session cannot
// be refreshed anymore.
export const setAuthFailureHandler = (handler) => {
  authFailureHandler = handler;
};

const api = axios.create({
  baseURL,
  withCredentials: true, // sends the refresh cookie
  timeout: 120000,
  headers: { 'Content-Type': 'application/json' },
});

// Plain instance without interceptors, used only for the refresh call.
const bare = axios.create({ baseURL, withCredentials: true, timeout: 120000 });

// All simultaneous 401s share ONE refresh request. The backend rotates refresh
// tokens (each works once), so two parallel refreshes would invalidate each other.
let refreshPromise = null;

export const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = bare
      .post('/auth/refresh')
      .then((res) => {
        const { user, accessToken: token } = res.data.data;
        setAccessToken(token);
        return { user, accessToken: token };
      })
      .catch((error) => {
        setAccessToken(null);
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthPath = AUTH_PATHS.some((path) => original?.url?.startsWith(path));

    if (status === 401 && original && !original._retry && !isAuthPath) {
      original._retry = true;
      try {
        const { accessToken: token } = await refreshSession();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch (refreshError) {
        // Only sign the user out when the server rejected the session. A network
        // error while refreshing should not log anyone out.
        if (refreshError.response?.status === 401) authFailureHandler?.();
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

// ---- Helpers used by every service -----------------------------------------

export const unwrap = (response) => response.data.data;

export const unwrapWithMeta = (response) => ({
  items: response.data.data,
  meta: response.data.meta || {},
});

// Removes empty filters so they are not sent as ?topic=&status=
export const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
  );

export default api;