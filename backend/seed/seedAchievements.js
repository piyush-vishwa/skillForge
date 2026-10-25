import { env } from '../config/env.js'; // loads .env and validates it
import { connectDB, disconnectDB } from '../config/db.js';
import Achievement from '../models/Achievement.js';
import { achievementDefinitions } from './achievementDefinitions.js';

// Safe to run repeatedly: badges are matched by `key`, so nothing is
// duplicated and users' unlocked badges are never touched.
const run = async () => {
  console.log(`[seed] Environment: ${env.nodeEnv}`);
  await connectDB();

  for (const definition of achievementDefinitions) {
    await Achievement.updateOne(
      { key: definition.key },
      { $set: { ...definition, isActive: true } },
      { upsert: true }
    );
  }

  const total = await Achievement.countDocuments();
  console.log(`[seed] Achievements ready: ${achievementDefinitions.length} defined, ${total} in database.`);
  await disconnectDB();
};

run().catch(async (error) => {
  console.error('[seed] Failed:', error);
  await disconnectDB().catch(() => {});
  process.exit(1);
});