import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env, validateEnv } from './config/env.js';
import { Listing } from './models/Listing.js';
import { seedDatabase } from './utils/seed.js';

const startServer = async () => {
  validateEnv();
  await connectDB();

  if (env.useMemoryDb && env.nodeEnv !== 'production') {
    const existingCount = await Listing.countDocuments();
    if (existingCount === 0) {
      const seeded = await seedDatabase({ clearExisting: false });
      console.info(
        `In-memory MongoDB seeded with ${seeded.listingsCount} properties and demo accounts.`
      );
    }
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.info(
      `StayScape API running in ${env.nodeEnv} mode on port ${env.port}`
    );
  });

  const shutdown = async (signal) => {
    console.info(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
