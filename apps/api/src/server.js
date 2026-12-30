import { env, validateProductionEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';

async function startServer() {
  validateProductionEnv();
  await connectDatabase();
  console.log('[DB] Connected to MongoDB successfully.');

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[API] NearBite backend listening on http://localhost:${env.PORT}${env.API_PREFIX}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[API] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      console.log('[API] Shutdown complete.');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[API] Failed to start server:', err);
  process.exit(1);
});
