import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getTodayDateString, shiftDateString } from '../src/utils/dates.js';
import {
  createAuthenticatedUser,
  resetTestDatabase,
  setupTestDatabase,
  teardownTestDatabase,
  type TestSession,
} from './helpers.js';

const today = getTodayDateString('UTC');
const yesterday = shiftDateString(today, -1);
const tomorrow = shiftDateString(today, 1);

async function postReading(
  session: TestSession,
  payload: Record<string, unknown>
) {
  return session.agent
    .post('/api/readings')
    .set('X-CSRF-Token', session.csrfToken)
    .send(payload);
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

describe('Glucose Readings CRUD & Validation API', () => {
  it('supports creating, reading, updating, and deleting a reading', async () => {
    const user = await createAuthenticatedUser('Alice', 'alice@example.com');

    const created = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'Morning (fasting)',
      glucoseValue: 98,
    });
    expect(created.status).toBe(201);
    const id = created.body.reading.id as number;
    expect(created.body.reading.glucoseValue).toBe(98);
    expect(created.body.reading.readingDate).toBe(yesterday);

    const fetched = await user.agent.get(`/api/readings/${id}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.reading.glucoseValue).toBe(98);

    // Updating the same reading excludes its own ID from duplicate detection
    const updated = await user.agent
      .patch(`/api/readings/${id}`)
      .set('X-CSRF-Token', user.csrfToken)
      .send({
        readingDate: yesterday,
        timeSlot: 'Morning (fasting)',
        glucoseValue: 104,
      });
    expect(updated.status).toBe(200);
    expect(updated.body.reading.glucoseValue).toBe(104);

    const deleted = await user.agent
      .delete(`/api/readings/${id}`)
      .set('X-CSRF-Token', user.csrfToken);
    expect(deleted.status).toBe(204);

    const afterDelete = await user.agent.get(`/api/readings/${id}`);
    expect(afterDelete.status).toBe(404);
  });

  it('prevents User A from viewing, editing, or deleting User B readings', async () => {
    const userA = await createAuthenticatedUser('User A', 'usera@example.com');
    const userB = await createAuthenticatedUser('User B', 'userb@example.com');

    const bReading = await postReading(userB, {
      readingDate: yesterday,
      timeSlot: 'After breakfast',
      glucoseValue: 132,
    });
    const bId = bReading.body.reading.id as number;

    expect((await userA.agent.get(`/api/readings/${bId}`)).status).toBe(404);
    expect(
      (
        await userA.agent
          .patch(`/api/readings/${bId}`)
          .set('X-CSRF-Token', userA.csrfToken)
          .send({ glucoseValue: 90 })
      ).status
    ).toBe(404);
    expect(
      (
        await userA.agent
          .delete(`/api/readings/${bId}`)
          .set('X-CSRF-Token', userA.csrfToken)
      ).status
    ).toBe(404);

    // Verify User B's record is untouched
    const verifyB = await userB.agent.get(`/api/readings/${bId}`);
    expect(verifyB.status).toBe(200);
    expect(verifyB.body.reading.glucoseValue).toBe(132);
  });

  it('enforces exact required, boundary (40/600), integer, and decimal validation messages', async () => {
    const user = await createAuthenticatedUser('Val User', 'val@example.com');

    const missing = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'Morning (fasting)',
    });
    expect(missing.status).toBe(400);
    expect(missing.body.error).toBe('Please enter a glucose value.');

    const emptyStr = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'Morning (fasting)',
      glucoseValue: '   ',
    });
    expect(emptyStr.status).toBe(400);
    expect(emptyStr.body.error).toBe('Please enter a glucose value.');

    for (const badValue of [39, 601, 120.5, '120.5', 'abc', -10]) {
      const res = await postReading(user, {
        readingDate: yesterday,
        timeSlot: 'Morning (fasting)',
        glucoseValue: badValue,
      });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe(
        'Value must be a whole number between 40 and 600 mg/dL.'
      );
    }

    // Exact boundaries 40 and 600 are accepted
    const minOk = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'Morning (fasting)',
      glucoseValue: 40,
    });
    expect(minOk.status).toBe(201);

    const maxOk = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'After dinner',
      glucoseValue: 600,
    });
    expect(maxOk.status).toBe(201);
  });

  it('enforces duplicate slot message, 4-reading daily limit, future date, and update collision', async () => {
    const user = await createAuthenticatedUser('Rules User', 'rules@example.com');

    // Future date rejected
    const future = await postReading(user, {
      readingDate: tomorrow,
      timeSlot: 'Morning (fasting)',
      glucoseValue: 100,
    });
    expect(future.status).toBe(400);
    expect(future.body.error).toBe('Date cannot be in the future.');

    // Invalid date and invalid slot rejected
    const invalidDate = await postReading(user, {
      readingDate: '2026-02-30',
      timeSlot: 'Morning (fasting)',
      glucoseValue: 100,
    });
    expect(invalidDate.status).toBe(400);

    const invalidSlot = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'Midnight snack',
      glucoseValue: 100,
    });
    expect(invalidSlot.status).toBe(400);

    // Duplicate slot rejected with exact slot name
    const lunch = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'After lunch',
      glucoseValue: 140,
    });
    expect(lunch.status).toBe(201);

    const dupLunch = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'After lunch',
      glucoseValue: 145,
    });
    expect(dupLunch.status).toBe(409);
    expect(dupLunch.body.error).toBe(
      'You already have an After lunch reading for this date.'
    );

    // Add remaining slots
    const morning = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'Morning (fasting)',
      glucoseValue: 95,
    });
    expect(morning.status).toBe(201);

    // Update collision: trying to change morning reading to After lunch
    const collision = await user.agent
      .patch(`/api/readings/${morning.body.reading.id}`)
      .set('X-CSRF-Token', user.csrfToken)
      .send({ timeSlot: 'After lunch' });
    expect(collision.status).toBe(409);
    expect(collision.body.error).toBe(
      'You already have an After lunch reading for this date.'
    );

    await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'After breakfast',
      glucoseValue: 130,
    });
    await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'After dinner',
      glucoseValue: 120,
    });

    // 5th reading rejected with daily limit message
    const fifth = await postReading(user, {
      readingDate: yesterday,
      timeSlot: 'After dinner',
      glucoseValue: 118,
    });
    expect(fifth.status).toBe(400);
    expect(fifth.body.error).toBe('You can add only 4 readings per day.');
  });

  it('handles concurrent duplicate slot inserts safely', async () => {
    const user = await createAuthenticatedUser('Race User', 'race@example.com');

    const [r1, r2] = await Promise.all([
      postReading(user, {
        readingDate: yesterday,
        timeSlot: 'After breakfast',
        glucoseValue: 125,
      }),
      postReading(user, {
        readingDate: yesterday,
        timeSlot: 'After breakfast',
        glucoseValue: 135,
      }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
  });

  it('returns accurate pagination metadata', async () => {
    const user = await createAuthenticatedUser('Page User', 'page@example.com');
    const slots = [
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner',
    ];

    for (let dayOffset = 1; dayOffset <= 3; dayOffset += 1) {
      const date = shiftDateString(today, -dayOffset);
      for (const slot of slots) {
        await postReading(user, {
          readingDate: date,
          timeSlot: slot,
          glucoseValue: 100 + dayOffset * 10,
        });
      }
    }

    const page1 = await user.agent.get('/api/readings?page=1&limit=5');
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(5);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 5,
      total: 12,
      totalPages: 3,
      hasNext: true,
      hasPrev: false,
    });

    const page3 = await user.agent.get('/api/readings?page=3&limit=5');
    expect(page3.body.data).toHaveLength(2);
    expect(page3.body.pagination.hasNext).toBe(false);
    expect(page3.body.pagination.hasPrev).toBe(true);
  });
});
