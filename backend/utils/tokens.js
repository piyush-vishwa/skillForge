import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// Access token: short-lived, sent by the client in the Authorization header.
export const signAccessToken = (userId) =>
  jwt.sign({ sub: String(userId), type: 'access' }, env.jwtAccessSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtAccessExpires,
  });

export const verifyAccessToken = (token) => {
  const payload = jwt.verify(token, env.jwtAccessSecret, { algorithms: ['HS256'] });
  if (payload.type !== 'access') throw new Error('Invalid token type');
  return payload;
};

// Refresh token: long-lived, stored in an HttpOnly cookie. Only its SHA-256
// hash is stored in the database, and it is rotated on every use.
export const signRefreshToken = (userId) => {
  const days = env.jwtRefreshExpiresDays;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const token = jwt.sign(
    { sub: String(userId), type: 'refresh', jti: crypto.randomUUID() },
    env.jwtRefreshSecret,
    { algorithm: 'HS256', expiresIn: `${days}d` }
  );
  return { token, expiresAt };
};

export const verifyRefreshToken = (token) => {
  const payload = jwt.verify(token, env.jwtRefreshSecret, { algorithms: ['HS256'] });
  if (payload.type !== 'refresh') throw new Error('Invalid token type');
  return payload;
};

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');