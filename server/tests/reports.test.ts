import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createAuthenticatedUser,
  resetTestDatabase,
  setupTestDatabase,
  teardownTestDatabase,
  type TestSession,
} from './helpers.js';

async function seedReading(
  session: TestSession,
  readingDate: string,
  timeSlot: string,
  glucoseValue: number
) {
  const res = await session.agent
    .post('/api/readings')
    .set('X-CSRF-Token', session.csrfToken)
    .send({ readingDate, timeSlot, glucoseValue });
  expect(res.status).toBe(201);
}

beforeAll(async () => {
  await setupTestDatabase();
});

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await teardownTestDatabase();
});

describe('Reports API', () => {
  it('returns empty summary (null avg/min/max, count 0) when no readings exist', async () => {
    const user = await createAuthenticatedUser('Empty User', 'empty@example.com');

    const res = await user.agent.get('/api/reports/daily?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.summary).toEqual({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    });
    expect(res.body.readings).toEqual([]);
  });

  it('computes accurate daily, month-to-date, and previous-month reports with strict user scoping', async () => {
    const userA = await createAuthenticatedUser('User A', 'rep-a@example.com');
    const userB = await createAuthenticatedUser('User B', 'rep-b@example.com');

    // Insert in non-chronological slot order for 2026-10-15
    await seedReading(userA, '2026-10-15', 'After dinner', 130);
    await seedReading(userA, '2026-10-15', 'Morning (fasting)', 90);
    await seedReading(userA, '2026-10-15', 'After lunch', 141);

    // Month-to-date boundary readings (included in Oct 1..Oct 15)
    await seedReading(userA, '2026-10-01', 'Morning (fasting)', 100);
    // Excluded from MTD for 2026-10-15 (after selected date)
    await seedReading(userA, '2026-10-16', 'Morning (fasting)', 200);

    // Previous calendar month (September 2026) readings
    await seedReading(userA, '2026-09-01', 'Morning (fasting)', 110);
    await seedReading(userA, '2026-09-30', 'After dinner', 155);
    // Outside previous month (August 2026)
    await seedReading(userA, '2026-08-31', 'Morning (fasting)', 300);

    // User B noise reading that must NEVER leak into User A's reports
    await seedReading(userB, '2026-10-15', 'Morning (fasting)', 500);
    await seedReading(userB, '2026-09-15', 'Morning (fasting)', 500);

    // 1. Daily report: ordered chronologically by slot
    const daily = await userA.agent.get('/api/reports/daily?date=2026-10-15');
    expect(daily.status).toBe(200);
    expect(daily.body.readings.map((r: { timeSlot: string }) => r.timeSlot)).toEqual([
      'Morning (fasting)',
      'After lunch',
      'After dinner',
    ]);
    // (90 + 141 + 130) / 3 = 120.333... -> 120.3
    expect(daily.body.summary).toEqual({
      highest: 141,
      lowest: 90,
      average: 120.3,
      count: 3,
    });

    // 2. Month-to-date report: 2026-10-01 through 2026-10-15 inclusive
    const mtd = await userA.agent.get('/api/reports/month-to-date?date=2026-10-15');
    expect(mtd.status).toBe(200);
    expect(mtd.body.startDate).toBe('2026-10-01');
    expect(mtd.body.endDate).toBe('2026-10-15');
    // (100 + 90 + 141 + 130) / 4 = 115.25 -> 115.3
    expect(mtd.body.summary).toEqual({
      highest: 141,
      lowest: 90,
      average: 115.3,
      count: 4,
    });

    // 3. Previous month report: ENTIRE September 2026 (2026-09-01..2026-09-30)
    const monthly = await userA.agent.get('/api/reports/monthly?date=2026-10-15');
    expect(monthly.status).toBe(200);
    expect(monthly.body.startDate).toBe('2026-09-01');
    expect(monthly.body.endDate).toBe('2026-09-30');
    // (110 + 155) / 2 = 132.5
    expect(monthly.body.summary).toEqual({
      highest: 155,
      lowest: 110,
      average: 132.5,
      count: 2,
    });
    expect(monthly.body.dailySeries).toHaveLength(2);
  });

  it('handles Jan/Dec year rollover in monthly report', async () => {
    const user = await createAuthenticatedUser('Roll User', 'roll@example.com');
    await seedReading(user, '2025-12-01', 'Morning (fasting)', 100);
    await seedReading(user, '2025-12-31', 'After dinner', 120);
    await seedReading(user, '2026-01-05', 'Morning (fasting)', 250);

    const monthly = await user.agent.get('/api/reports/monthly?date=2026-01-15');
    expect(monthly.status).toBe(200);
    expect(monthly.body.startDate).toBe('2025-12-01');
    expect(monthly.body.endDate).toBe('2025-12-31');
    expect(monthly.body.summary).toEqual({
      highest: 120,
      lowest: 100,
      average: 110,
      count: 2,
    });
  });
});
