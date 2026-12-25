import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { query } from '../src/db/pool.js';
import {
  app,
  createAuthenticatedUser,
  resetTestDatabase,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers.js';

beforeAll(async () => {
  await setupTestDatabase();
});

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await teardownTestDatabase();
});

describe('Authentication API', () => {
  it('registers a user, normalizes email, hashes password with bcrypt, and sets HttpOnly cookie', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '  Maya Patel  ',
      email: '  Maya.Patel@Example.COM  ',
      password: 'StrongPassword123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('maya.patel@example.com');
    expect(res.body.user.name).toBe('Maya Patel');
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();

    const setCookies = res.headers['set-cookie'] as unknown as string[];
    expect(setCookies.some((c) => c.startsWith('sweety_token=') && c.includes('HttpOnly'))).toBe(true);

    // Verify plaintext password is never stored in DB
    const dbUser = await query<{ password_hash: string }>(
      'SELECT password_hash FROM users WHERE email = $1',
      ['maya.patel@example.com']
    );
    expect(dbUser.rows[0].password_hash).not.toBe('StrongPassword123!');
    expect(dbUser.rows[0].password_hash.startsWith('$2')).toBe(true);
  });

  it('rejects duplicate emails regardless of casing or whitespace', async () => {
    await createAuthenticatedUser('User One', 'dup@example.com');

    const res = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: '  DUP@EXAMPLE.COM ',
      password: 'AnotherPassword123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
  });

  it('logs in with valid credentials and rejects invalid credentials', async () => {
    await createAuthenticatedUser('Alex', 'alex@example.com', 'CorrectPass123!');

    const badPass = await request(app).post('/api/auth/login').send({
      email: 'alex@example.com',
      password: 'WrongPassword!',
    });
    expect(badPass.status).toBe(401);
    expect(badPass.body.error).toBe('Invalid email or password.');

    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'CorrectPass123!',
    });
    expect(unknownUser.status).toBe(401);

    const ok = await request(app).post('/api/auth/login').send({
      email: 'ALEX@example.com',
      password: 'CorrectPass123!',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe('alex@example.com');
  });

  it('blocks unauthenticated requests to protected endpoints', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/readings')).status).toBe(401);
    expect((await request(app).post('/api/readings').send({})).status).toBe(401);
    expect(
      (await request(app).get('/api/reports/daily?date=2026-10-15')).status
    ).toBe(401);
    expect(
      (await request(app).get('/api/reports/month-to-date?date=2026-10-15')).status
    ).toBe(401);
    expect(
      (await request(app).get('/api/reports/monthly?date=2026-10-15')).status
    ).toBe(401);
  });

  it('enforces CSRF header on mutating cookie-authenticated requests', async () => {
    const user = await createAuthenticatedUser('Csrf User', 'csrf@example.com');

    const missingCsrf = await user.agent.post('/api/readings').send({
      readingDate: '2026-10-15',
      timeSlot: 'Morning (fasting)',
      glucoseValue: 100,
    });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.code).toBe('CSRF_INVALID');

    const withCsrf = await user.agent
      .post('/api/readings')
      .set('X-CSRF-Token', user.csrfToken)
      .send({
        readingDate: '2026-10-15',
        timeSlot: 'Morning (fasting)',
        glucoseValue: 100,
      });
    expect(withCsrf.status).toBe(201);
  });

  it('logs out and clears session cookie', async () => {
    const user = await createAuthenticatedUser('Logout User', 'logout@example.com');

    const meBefore = await user.agent.get('/api/auth/me');
    expect(meBefore.status).toBe(200);

    const logoutRes = await user.agent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', user.csrfToken);
    expect(logoutRes.status).toBe(200);

    const meAfter = await user.agent.get('/api/auth/me');
    expect(meAfter.status).toBe(401);
  });

  it('requires auth and CSRF, validates inputs, and changes password securely', async () => {
    expect(
      (
        await request(app).post('/api/auth/change-password').send({
          currentPassword: 'Password123!',
          newPassword: 'NewPassword123!',
          confirmPassword: 'NewPassword123!',
        })
      ).status
    ).toBe(401);

    const user = await createAuthenticatedUser(
      'Change Pass',
      'changepass@example.com',
      'OldPassword123!'
    );

    const missingCsrf = await user.agent.post('/api/auth/change-password').send({
      currentPassword: 'OldPassword123!',
      newPassword: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
    });
    expect(missingCsrf.status).toBe(403);

    const wrongCurrent = await user.agent
      .post('/api/auth/change-password')
      .set('X-CSRF-Token', user.csrfToken)
      .send({
        currentPassword: 'WrongPassword!',
        newPassword: 'NewPassword123!',
        confirmPassword: 'NewPassword123!',
      });
    expect(wrongCurrent.status).toBe(400);
    expect(wrongCurrent.body.error).toBe('Current password is incorrect.');

    const mismatch = await user.agent
      .post('/api/auth/change-password')
      .set('X-CSRF-Token', user.csrfToken)
      .send({
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword123!',
        confirmPassword: 'DifferentPassword123!',
      });
    expect(mismatch.status).toBe(400);
    expect(mismatch.body.error).toBe('New passwords do not match.');

    const samePassword = await user.agent
      .post('/api/auth/change-password')
      .set('X-CSRF-Token', user.csrfToken)
      .send({
        currentPassword: 'OldPassword123!',
        newPassword: 'OldPassword123!',
        confirmPassword: 'OldPassword123!',
      });
    expect(samePassword.status).toBe(400);
    expect(samePassword.body.error).toBe(
      'New password must be different from your current password.'
    );

    const ok = await user.agent
      .post('/api/auth/change-password')
      .set('X-CSRF-Token', user.csrfToken)
      .send({
        currentPassword: 'OldPassword123!',
        newPassword: 'BrandNewPassword123!',
        confirmPassword: 'BrandNewPassword123!',
      });
    expect(ok.status).toBe(200);
    expect(ok.body.message).toBe('Password updated successfully.');

    // Old password no longer works
    const oldLogin = await request(app).post('/api/auth/login').send({
      email: 'changepass@example.com',
      password: 'OldPassword123!',
    });
    expect(oldLogin.status).toBe(401);

    // New password works
    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'changepass@example.com',
      password: 'BrandNewPassword123!',
    });
    expect(newLogin.status).toBe(200);
  });
});
