import type { PoolClient } from 'pg';
import type { TimeSlot } from '../constants/glucose.js';
import { query } from '../db/pool.js';

export interface ReadingRow {
  id: number;
  user_id: number;
  reading_date: string;
  time_slot: TimeSlot;
  glucose_value: number;
  created_at: Date;
  updated_at: Date;
}

export interface ReadingDTO {
  id: number;
  readingDate: string;
  timeSlot: TimeSlot;
  glucoseValue: number;
  createdAt: string;
  updatedAt: string;
}

export function toReadingDTO(row: ReadingRow): ReadingDTO {
  return {
    id: row.id,
    readingDate: row.reading_date,
    timeSlot: row.time_slot,
    glucoseValue: row.glucose_value,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'Morning (fasting)' THEN 1
    WHEN 'After breakfast' THEN 2
    WHEN 'After lunch' THEN 3
    WHEN 'After dinner' THEN 4
    ELSE 5
  END
`;

/**
 * Acquires a transaction-scoped advisory lock per (user_id, reading_date)
 * so concurrent inserts/updates cannot bypass the 4-reading limit or race
 * on validation checks.
 */
export async function lockUserDate(
  client: PoolClient,
  userId: number,
  readingDate: string
): Promise<void> {
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
    `sweety:${userId}:${readingDate}`,
  ]);
}

export async function countReadingsForDate(
  client: PoolClient,
  userId: number,
  readingDate: string,
  excludeId?: number
): Promise<number> {
  if (excludeId !== undefined) {
    const result = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
      [userId, readingDate, excludeId]
    );
    return Number(result.rows[0].count);
  }
  const result = await client.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count
     FROM glucose_readings
     WHERE user_id = $1 AND reading_date = $2`,
    [userId, readingDate]
  );
  return Number(result.rows[0].count);
}

export async function findReadingByUserDateSlot(
  client: PoolClient,
  userId: number,
  readingDate: string,
  timeSlot: TimeSlot,
  excludeId?: number
): Promise<ReadingRow | null> {
  if (excludeId !== undefined) {
    const result = await client.query<ReadingRow>(
      `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2 AND time_slot = $3 AND id <> $4
       LIMIT 1`,
      [userId, readingDate, timeSlot, excludeId]
    );
    return result.rows[0] ?? null;
  }
  const result = await client.query<ReadingRow>(
    `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
     FROM glucose_readings
     WHERE user_id = $1 AND reading_date = $2 AND time_slot = $3
     LIMIT 1`,
    [userId, readingDate, timeSlot]
  );
  return result.rows[0] ?? null;
}

export async function insertReading(
  client: PoolClient,
  input: {
    userId: number;
    readingDate: string;
    timeSlot: TimeSlot;
    glucoseValue: number;
  }
): Promise<ReadingRow> {
  const result = await client.query<ReadingRow>(
    `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
     VALUES ($1, $2, $3, $4)
     RETURNING id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at`,
    [input.userId, input.readingDate, input.timeSlot, input.glucoseValue]
  );
  return result.rows[0];
}

export async function findReadingByIdForUser(
  userId: number,
  readingId: number,
  client?: PoolClient
): Promise<ReadingRow | null> {
  const text = `
    SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
    FROM glucose_readings
    WHERE id = $1 AND user_id = $2
    LIMIT 1
  `;
  const result = client
    ? await client.query<ReadingRow>(text, [readingId, userId])
    : await query<ReadingRow>(text, [readingId, userId]);
  return result.rows[0] ?? null;
}

export async function updateReadingRow(
  client: PoolClient,
  input: {
    userId: number;
    readingId: number;
    readingDate: string;
    timeSlot: TimeSlot;
    glucoseValue: number;
  }
): Promise<ReadingRow | null> {
  const result = await client.query<ReadingRow>(
    `UPDATE glucose_readings
     SET reading_date = $1,
         time_slot = $2,
         glucose_value = $3,
         updated_at = NOW()
     WHERE id = $4 AND user_id = $5
     RETURNING id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at`,
    [
      input.readingDate,
      input.timeSlot,
      input.glucoseValue,
      input.readingId,
      input.userId,
    ]
  );
  return result.rows[0] ?? null;
}

export async function deleteReadingRow(
  userId: number,
  readingId: number
): Promise<boolean> {
  const result = await query(
    `DELETE FROM glucose_readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function listReadingsForUser(input: {
  userId: number;
  date?: string;
  page: number;
  limit: number;
}): Promise<{ rows: ReadingRow[]; total: number }> {
  const conditions: string[] = ['user_id = $1'];
  const params: unknown[] = [input.userId];

  if (input.date) {
    params.push(input.date);
    conditions.push(`reading_date = $${params.length}`);
  }

  const whereClause = conditions.join(' AND ');

  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM glucose_readings WHERE ${whereClause}`,
    params
  );
  const total = Number(countResult.rows[0].count);

  const offset = (input.page - 1) * input.limit;
  const listParams = [...params, input.limit, offset];
  const rowsResult = await query<ReadingRow>(
    `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
     FROM glucose_readings
     WHERE ${whereClause}
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
     LIMIT $${listParams.length - 1}
     OFFSET $${listParams.length}`,
    listParams
  );

  return { rows: rowsResult.rows, total };
}

export interface ReportSummaryRow {
  count: string;
  highest: number | null;
  lowest: number | null;
  average: string | null;
}

export async function getReportSummaryForRange(
  userId: number,
  startDate: string,
  endDate: string
): Promise<ReportSummaryRow> {
  const result = await query<ReportSummaryRow>(
    `SELECT
       COUNT(*)::text AS count,
       MAX(glucose_value) AS highest,
       MIN(glucose_value) AS lowest,
       ROUND(AVG(glucose_value)::numeric, 1)::text AS average
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, startDate, endDate]
  );
  return result.rows[0];
}

export async function getReadingsForDateChronological(
  userId: number,
  date: string
): Promise<ReadingRow[]> {
  const result = await query<ReadingRow>(
    `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
     FROM glucose_readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY ${SLOT_ORDER_SQL} ASC`,
    [userId, date]
  );
  return result.rows;
}

export interface DailySeriesRow {
  reading_date: string;
  average: string;
  highest: number;
  lowest: number;
  count: string;
}

export async function getDailySeriesForRange(
  userId: number,
  startDate: string,
  endDate: string
): Promise<DailySeriesRow[]> {
  const result = await query<DailySeriesRow>(
    `SELECT
       reading_date,
       ROUND(AVG(glucose_value)::numeric, 1)::text AS average,
       MAX(glucose_value) AS highest,
       MIN(glucose_value) AS lowest,
       COUNT(*)::text AS count
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3
     GROUP BY reading_date
     ORDER BY reading_date ASC`,
    [userId, startDate, endDate]
  );
  return result.rows;
}
