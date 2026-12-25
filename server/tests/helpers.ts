import request from 'supertest';
import { createApp } from '../src/app.js';
import { resetEnvCacheForTests } from '../src/config/env.js';
import { runMigrations } from '../src/db/migrate.js';
import { closePool, createPool, query, setPool } from '../src/db/pool.js';

// Ensure test environment defaults before app/env initialization.
process.env.NODE_ENV = 'test';
process.env.APP_TIMEZONE = process.env.APP_TIMEZONE || 'UTC';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-jwt-secret-key-for-sweety-tests-only-12345';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  process.env.DATABASE_URL ||
  'postgresql://sweety:sweety_dev_password@localhost:5432/sweety_test_db';
process.env.TEST_DATABASE_URL = process.env.DATABASE_URL;
process.env.BCRYPT_ROUNDS = '4'; // Faster hashing during test suite only
process.env.COOKIE_SECURE = 'false';

resetEnvCacheForTests();

export const app = createApp();

export async function setupTestDatabase(): Promise<void> {
  const pool = createPool(process.env.TEST_DATABASE_URL!);
  setPool(pool);
  await runMigrations(pool);
}

export async function resetTestDatabase(): Promise<void> {
  await query('TRUNCATE TABLE glucose_readings, users RESTART IDENTITY CASCADE');
}

export async function teardownTestDatabase(): Promise<void> {
  await closePool();
}

export interface TestSession {
  agent: ReturnType<typeof request.agent>;
  csrfToken: string;
  userId: number;
  email: string;
}

export async function createAuthenticatedUser(
  name: string,
  email: string,
  password = 'Password123!'
): Promise<TestSession> {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password,
  });

  if (res.status !== 201) {
    throw new Error(
      `Failed to register test user (${res.status}): ${JSON.stringify(res.body)}`
    );
  }

  return {
    agent,
    csrfToken: res.body.csrfToken as string,
    userId: res.body.user.id as number,
    email: res.body.user.email as string,
  };
}
