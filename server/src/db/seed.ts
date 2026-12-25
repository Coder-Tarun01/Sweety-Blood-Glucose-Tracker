import bcrypt from 'bcrypt';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getEnv } from '../config/env.js';
import { TIME_SLOTS, type TimeSlot } from '../constants/glucose.js';
import { closePool, query } from './pool.js';
import { getTodayDateString, shiftDateString } from '../utils/dates.js';

/**
 * Repeatable synthetic seed script.
 * - Creates or reuses the clearly identified demo account (`DEMO_USER_EMAIL`).
 * - Inserts deterministic synthetic glucose readings spanning the previous
 *   two calendar months through today so Daily, Month-to-date, and Previous
 *   Month reports (and the Recharts chart) all have realistic data.
 * - Uses ON CONFLICT DO NOTHING so it never overwrites existing user readings.
 */
function deterministicGlucoseValue(dateStr: string, slotIndex: number): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i += 1) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) % 997;
  }
  const slotBaselines = [96, 134, 128, 121];
  const variation = ((hash + slotIndex * 17) % 35) - 12; // range roughly -12..+22
  return Math.max(40, Math.min(600, slotBaselines[slotIndex] + variation));
}

export async function seedDatabase(): Promise<void> {
  const env = getEnv();
  const normalizedEmail = env.DEMO_USER_EMAIL.trim().toLowerCase();

  let userId: number;
  const existingUser = await query<{ id: number }>(
    'SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
    [normalizedEmail]
  );

  if (existingUser.rows[0]) {
    userId = existingUser.rows[0].id;
    console.info(`Demo user already exists (${normalizedEmail}), preserving account.`);
  } else {
    const passwordHash = await bcrypt.hash(env.DEMO_USER_PASSWORD, env.BCRYPT_ROUNDS);
    const created = await query<{ id: number }>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [env.DEMO_USER_NAME, normalizedEmail, passwordHash]
    );
    userId = created.rows[0].id;
    console.info(`Created demo user: ${normalizedEmail}`);
  }

  const today = getTodayDateString(env.APP_TIMEZONE);
  const startDate = shiftDateString(today, -65);

  let insertedCount = 0;
  let current = startDate;

  while (current <= today) {
    // Keep today partially filled (first 2 slots) so users can immediately test adding
    // readings for today without hitting the 4-reading limit.
    const dayOffset = current === today ? 2 : TIME_SLOTS.length;

    // Skip occasional historical days so the chart looks natural
    const dayNumber = Number(current.slice(-2));
    const shouldSkipDay = current !== today && dayNumber % 9 === 0;

    if (!shouldSkipDay) {
      for (let i = 0; i < dayOffset; i += 1) {
        const slot: TimeSlot = TIME_SLOTS[i];
        const value = deterministicGlucoseValue(current, i);

        // Leave one slot missing occasionally on older days
        if (current !== today && i === 2 && dayNumber % 5 === 0) {
          continue;
        }

        const result = await query(
          `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING`,
          [userId, current, slot, value]
        );
        insertedCount += result.rowCount ?? 0;
      }
    }

    current = shiftDateString(current, 1);
  }

  console.info(
    `Seed complete for ${normalizedEmail}: inserted ${insertedCount} new synthetic readings (existing readings untouched).`
  );
}

const isExecutedDirectly =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isExecutedDirectly) {
  seedDatabase()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await closePool();
    });
}
