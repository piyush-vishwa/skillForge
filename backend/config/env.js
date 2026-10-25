import dotenv from 'dotenv';

dotenv.config();

const REQUIRED = [
  'MONGODB_URI',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'CLIENT_URL',
];

const missing = REQUIRED.filter((key) => !process.env[key] || !process.env[key].trim());

if (missing.length > 0) {
  console.error(
    `\n[env] Missing required environment variables: ${missing.join(', ')}\n` +
      '[env] Copy backend/.env.example to backend/.env and fill in the values.\n'
  );
  process.exit(1);
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

if (process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET) {
  console.error('[env] JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different.');
  process.exit(1);
}

if (isProduction) {
  const weak =
    process.env.JWT_ACCESS_SECRET.length < 32 || process.env.JWT_REFRESH_SECRET.length < 32;
  if (weak) {
    console.error('[env] In production, JWT secrets must be at least 32 characters long.');
    process.exit(1);
  }
} else if (
  process.env.JWT_ACCESS_SECRET.length < 32 ||
  process.env.JWT_REFRESH_SECRET.length < 32
) {
  console.warn('[env] Warning: JWT secrets should be at least 32 characters long.');
}

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpiresDays: Number(process.env.JWT_REFRESH_EXPIRES_DAYS) || 7,
  clientUrl: process.env.CLIENT_URL.replace(/\/+$/, ''),
  // Timezone policy: every user has a stored IANA timezone. Study "days" are
  // computed in that timezone. This is the fallback for new users.
  defaultTimezone: 'Asia/Kolkata',
};