import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { runMigrations } from './db/migrate.js';
import { closePool } from './db/pool.js';

async function start(): Promise<void> {
  const env = getEnv();

  // Optional convenience in container startup: run pending idempotent migrations
  // when AUTO_MIGRATE=true (enabled in Docker Compose).
  if (process.env.AUTO_MIGRATE === 'true') {
    const applied = await runMigrations();
    if (applied.length > 0) {
      console.info(`Applied migrations on startup: ${applied.join(', ')}`);
    }
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.info(
      `Sweety API server running on http://localhost:${env.PORT} (${env.NODE_ENV}, tz=${env.APP_TIMEZONE})`
    );
  });

  const shutdown = (signal: string) => {
    console.info(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  console.error('Failed to start Sweety API server:', err);
  process.exit(1);
});
