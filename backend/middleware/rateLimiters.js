import rateLimit from 'express-rate-limit';

const buildLimiter = ({ windowMs, limit, message, skipSuccessfulRequests = false }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests,
    handler: (req, res) => {
      res.status(429).json({ success: false, message });
    },
  });

// Login and register: only failed attempts count, which slows brute force
// attacks without blocking real users who sign in successfully.
export const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: 'Too many attempts. Please try again in 15 minutes.',
});

// Refresh-token endpoint (called automatically by the frontend).
export const refreshLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  message: 'Too many session refresh requests. Please try again later.',
});

// General limiter for the whole API.
export const apiLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  message: 'Too many requests. Please slow down.',
});