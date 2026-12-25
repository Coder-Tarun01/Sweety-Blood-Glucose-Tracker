import { getEnv } from '../config/env.js';
import {
  MAX_READINGS_PER_DAY,
  VALIDATION_MESSAGES,
  duplicateSlotMessage,
  type TimeSlot,
} from '../constants/glucose.js';
import { withTransaction } from '../db/pool.js';
import {
  countReadingsForDate,
  deleteReadingRow,
  findReadingByIdForUser,
  findReadingByUserDateSlot,
  insertReading,
  listReadingsForUser,
  lockUserDate,
  toReadingDTO,
  updateReadingRow,
  type ReadingDTO,
} from '../repositories/readingRepository.js';
import { getTodayDateString } from '../utils/dates.js';
import { AppError, isPgError } from '../utils/errors.js';
import type {
  CreateReadingInput,
  ListReadingsQuery,
  UpdateReadingInput,
} from '../validation/readings.js';

function assertNotFutureDate(readingDate: string): void {
  const env = getEnv();
  const today = getTodayDateString(env.APP_TIMEZONE);
  if (readingDate > today) {
    throw new AppError(400, VALIDATION_MESSAGES.futureDate, 'FUTURE_DATE', {
      readingDate: VALIDATION_MESSAGES.futureDate,
    });
  }
}

function handleConstraintConflict(err: unknown, timeSlot: TimeSlot): never {
  if (isPgError(err) && err.code === '23505') {
    const message = duplicateSlotMessage(timeSlot);
    throw new AppError(409, message, 'DUPLICATE_SLOT', {
      timeSlot: message,
    });
  }
  throw err;
}

export async function createReading(
  userId: number,
  input: CreateReadingInput
): Promise<ReadingDTO> {
  assertNotFutureDate(input.readingDate);

  try {
    return await withTransaction(async (client) => {
      await lockUserDate(client, userId, input.readingDate);

      const dailyCount = await countReadingsForDate(
        client,
        userId,
        input.readingDate
      );
      if (dailyCount >= MAX_READINGS_PER_DAY) {
        throw new AppError(
          400,
          VALIDATION_MESSAGES.maxDailyReadings,
          'DAILY_LIMIT_REACHED',
          { readingDate: VALIDATION_MESSAGES.maxDailyReadings }
        );
      }

      const duplicate = await findReadingByUserDateSlot(
        client,
        userId,
        input.readingDate,
        input.timeSlot
      );
      if (duplicate) {
        const message = duplicateSlotMessage(input.timeSlot);
        throw new AppError(409, message, 'DUPLICATE_SLOT', {
          timeSlot: message,
        });
      }

      const created = await insertReading(client, {
        userId,
        readingDate: input.readingDate,
        timeSlot: input.timeSlot,
        glucoseValue: input.glucoseValue,
      });

      return toReadingDTO(created);
    });
  } catch (err) {
    handleConstraintConflict(err, input.timeSlot);
  }
}

export async function getReadingById(
  userId: number,
  readingId: number
): Promise<ReadingDTO> {
  const row = await findReadingByIdForUser(userId, readingId);
  if (!row) {
    throw new AppError(404, 'Reading not found.', 'READING_NOT_FOUND');
  }
  return toReadingDTO(row);
}

export async function listReadings(
  userId: number,
  queryParams: ListReadingsQuery
): Promise<{
  data: ReadingDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}> {
  const { rows, total } = await listReadingsForUser({
    userId,
    date: queryParams.date,
    page: queryParams.page,
    limit: queryParams.limit,
  });

  const totalPages = total === 0 ? 0 : Math.ceil(total / queryParams.limit);

  return {
    data: rows.map(toReadingDTO),
    pagination: {
      page: queryParams.page,
      limit: queryParams.limit,
      total,
      totalPages,
      hasNext: queryParams.page < totalPages,
      hasPrev: queryParams.page > 1,
    },
  };
}

export async function updateReading(
  userId: number,
  readingId: number,
  input: UpdateReadingInput
): Promise<ReadingDTO> {
  // Preliminary ownership check before acquiring locks
  const existingPreview = await findReadingByIdForUser(userId, readingId);
  if (!existingPreview) {
    throw new AppError(404, 'Reading not found.', 'READING_NOT_FOUND');
  }

  const targetDate = input.readingDate ?? existingPreview.reading_date;
  const targetSlot = input.timeSlot ?? existingPreview.time_slot;

  assertNotFutureDate(targetDate);

  try {
    return await withTransaction(async (client) => {
      // Lock dates in deterministic sorted order to prevent deadlocks
      const datesToLock = Array.from(
        new Set([existingPreview.reading_date, targetDate])
      ).sort();
      for (const dateKey of datesToLock) {
        await lockUserDate(client, userId, dateKey);
      }

      // Re-fetch inside the transaction to verify ownership and latest state
      const existing = await findReadingByIdForUser(userId, readingId, client);
      if (!existing) {
        throw new AppError(404, 'Reading not found.', 'READING_NOT_FOUND');
      }

      const finalDate = input.readingDate ?? existing.reading_date;
      const finalSlot = input.timeSlot ?? existing.time_slot;
      const finalValue = input.glucoseValue ?? existing.glucose_value;

      assertNotFutureDate(finalDate);

      const countExcludingSelf = await countReadingsForDate(
        client,
        userId,
        finalDate,
        readingId
      );
      if (countExcludingSelf >= MAX_READINGS_PER_DAY) {
        throw new AppError(
          400,
          VALIDATION_MESSAGES.maxDailyReadings,
          'DAILY_LIMIT_REACHED',
          { readingDate: VALIDATION_MESSAGES.maxDailyReadings }
        );
      }

      const duplicate = await findReadingByUserDateSlot(
        client,
        userId,
        finalDate,
        finalSlot,
        readingId
      );
      if (duplicate) {
        const message = duplicateSlotMessage(finalSlot);
        throw new AppError(409, message, 'DUPLICATE_SLOT', {
          timeSlot: message,
        });
      }

      const updated = await updateReadingRow(client, {
        userId,
        readingId,
        readingDate: finalDate,
        timeSlot: finalSlot,
        glucoseValue: finalValue,
      });

      if (!updated) {
        throw new AppError(404, 'Reading not found.', 'READING_NOT_FOUND');
      }

      return toReadingDTO(updated);
    });
  } catch (err) {
    handleConstraintConflict(err, targetSlot);
  }
}

export async function deleteReading(
  userId: number,
  readingId: number
): Promise<void> {
  const deleted = await deleteReadingRow(userId, readingId);
  if (!deleted) {
    throw new AppError(404, 'Reading not found.', 'READING_NOT_FOUND');
  }
}
