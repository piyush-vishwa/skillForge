import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';
import { REFRESH_COOKIE_NAME, clearRefreshCookie, setRefreshCookie } from '../utils/cookies.js';
import { isValidTimezone } from '../utils/dateUtils.js';
import { getLevelProgress } from '../utils/xp.js';

const MAX_SESSIONS_PER_USER = 5;

// Used so a login for an unknown email takes about as long as a real one.
const DUMMY_HASH = bcrypt.hashSync('skillforge-dummy-password', 12);

// The user object sent to the client: public fields plus level information.
export const serializeUser = (user) => ({
  ...user.toJSON(),
  level: getLevelProgress(user.totalXp),
});

// Creates a new access token and a rotated refresh token, stores the refresh
// token's hash, and sets the HttpOnly cookie. Returns the access token.
const issueSession = async (req, res, userId) => {
  const accessToken = signAccessToken(userId);
  const { token, expiresAt } = signRefreshToken(userId);

  const entry = {
    tokenHash: hashToken(token),
    expiresAt,
    createdAt: new Date(),
    userAgent: (req.get('user-agent') || '').slice(0, 200),
  };

  // Remove expired tokens, then add the new one (keep only the newest few).
  await User.updateOne(
    { _id: userId },
    { $pull: { refreshTokens: { expiresAt: { $lte: new Date() } } } }
  );
  await User.updateOne(
    { _id: userId },
    { $push: { refreshTokens: { $each: [entry], $slice: -MAX_SESSIONS_PER_USER } } }
  );

  setRefreshCookie(res, token, expiresAt);
  return accessToken;
};

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, timezone } = req.body;

  const existing = await User.exists({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const user = await User.create({
    name,
    email,
    password,
    timezone: isValidTimezone(timezone) ? timezone : env.defaultTimezone,
  });

  const accessToken = await issueSession(req, res, user._id);

  res.status(201).json({
    success: true,
    message: 'Account created',
    data: { user: serializeUser(user), accessToken },
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  if (!user || !passwordMatches) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const now = new Date();
  await User.updateOne({ _id: user._id }, { lastLoginAt: now });
  user.lastLoginAt = now;

  const accessToken = await issueSession(req, res, user._id);

  res.json({
    success: true,
    message: 'Logged in',
    data: { user: serializeUser(user), accessToken },
  });
});

// POST /api/auth/refresh
// Reads the HttpOnly cookie. Each refresh token works only once: it is removed
// from the database and replaced by a new one (rotation).
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) throw ApiError.unauthorized('No refresh token');

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    clearRefreshCookie(res);
    throw ApiError.unauthorized('Session expired. Please sign in again.');
  }

  const hash = hashToken(token);

  // Atomic: only one request can consume a given refresh token.
  const user = await User.findOneAndUpdate(
    {
      _id: payload.sub,
      refreshTokens: { $elemMatch: { tokenHash: hash, expiresAt: { $gt: new Date() } } },
    },
    { $pull: { refreshTokens: { tokenHash: hash } } },
    { new: true }
  );

  if (!user) {
    clearRefreshCookie(res);
    throw ApiError.unauthorized('Session expired. Please sign in again.');
  }

  const accessToken = await issueSession(req, res, user._id);

  res.json({
    success: true,
    data: { user: serializeUser(user), accessToken },
  });
});

// POST /api/auth/logout
// Public on purpose: it works even when the access token has already expired.
export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];

  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await User.updateOne(
        { _id: payload.sub },
        { $pull: { refreshTokens: { tokenHash: hashToken(token) } } }
      );
    } catch {
      // Invalid or expired token: nothing to remove from the database.
    }
  }

  clearRefreshCookie(res);
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: serializeUser(req.user) } });
});

// PATCH /api/auth/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio } = req.body;

  if (name !== undefined) req.user.name = name;
  if (bio !== undefined) req.user.bio = bio;

  await req.user.save();

  res.json({
    success: true,
    message: 'Profile updated',
    data: { user: serializeUser(req.user) },
  });
});

// POST /api/auth/change-password
// Signs the user out of every other device and keeps this one signed in.
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw ApiError.unauthorized('User no longer exists');

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new ApiError(422, 'Current password is incorrect', [
      { field: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  }

  user.password = newPassword; // hashed by the pre-save hook
  await user.save();

  await User.updateOne({ _id: user._id }, { $set: { refreshTokens: [] } });
  const accessToken = await issueSession(req, res, user._id);

  res.json({
    success: true,
    message: 'Password changed. Other devices were signed out.',
    data: { user: serializeUser(user), accessToken },
  });
});