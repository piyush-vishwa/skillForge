import mongoose from 'mongoose';
import { env } from './config/env.js'; // validates environment variables first
import { connectDB, disconnectDB } from './config/db.js';
import app from './app.js'; // importing the app also registers every model

const start = async () => {
  await connectDB();

  // Build indexes before serving requests. The unique and partial indexes
  // (one open session per user, one XP event per key) must exist.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  const server = app.listen(env.port, () => {
    console.log(`[server] SkillForge API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled rejection:', reason);
});

start().catch((error) => {
  console.error('[server] Failed to start:', error);
  process.exit(1);
});