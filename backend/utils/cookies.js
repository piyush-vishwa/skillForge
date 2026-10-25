import { env } from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'sf_refresh';

// Development: frontend (localhost:5173) and backend (localhost:5000) are the
// same "site", so SameSite=Lax works and no HTTPS is needed.
// Production: Secure is required, and SameSite=None allows a frontend and API
// hosted on different domains. If both share one domain, you can use 'lax'.
const baseOptions = () => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? 'none' : 'lax',
  path: '/api/auth',
});

export const setRefreshCookie = (res, token, expiresAt) => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...baseOptions(),
    expires: expiresAt,
  });
};

export const clearRefreshCookie = (res) => {
  // Options must match those used when the cookie was set.
  res.clearCookie(REFRESH_COOKIE_NAME, baseOptions());
};