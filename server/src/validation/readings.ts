import { z } from 'zod';
import {
  GLUCOSE_MAX,
  GLUCOSE_MIN,
  TIME_SLOTS,
  VALIDATION_MESSAGES,
} from '../constants/glucose.js';
import { isValidDateString } from '../utils/dates.js';

export const dateStringSchema = z
  .string({ required_error: VALIDATION_MESSAGES.invalidDate })
  .trim()
  .refine(isValidDateString, {
    message: VALIDATION_MESSAGES.invalidDate,
  });

export const timeSlotSchema = z.enum(TIME_SLOTS, {
  errorMap: () => ({ message: VALIDATION_MESSAGES.invalidSlot }),
});

/**
 * Validates glucose value with exact assignment error messages:
 * - missing/empty -> "Please enter a glucose value."
 * - non-integer, decimal, NaN, <40, or >600 -> "Value must be a whole number between 40 and 600 mg/dL."
 */
export const glucoseValueSchema = z.preprocess((raw) => {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') return undefined;
    // Reject strings like "120abc" or "120.5" accurately
    if (!/^-?\d+$/.test(trimmed)) return NaN;
    return Number(trimmed);
  }
  return raw;
}, z
  .number({
    required_error: VALIDATION_MESSAGES.glucoseRequired,
    invalid_type_error: VALIDATION_MESSAGES.glucoseRange,
  })
  .finite(VALIDATION_MESSAGES.glucoseRange)
  .int(VALIDATION_MESSAGES.glucoseRange)
  .min(GLUCOSE_MIN, VALIDATION_MESSAGES.glucoseRange)
  .max(GLUCOSE_MAX, VALIDATION_MESSAGES.glucoseRange));

export const createReadingSchema = z.object({
  readingDate: dateStringSchema,
  timeSlot: timeSlotSchema,
  glucoseValue: glucoseValueSchema,
});

export const updateReadingSchema = z
  .object({
    readingDate: dateStringSchema.optional(),
    timeSlot: timeSlotSchema.optional(),
    glucoseValue: glucoseValueSchema.optional(),
  })
  .refine(
    (data) =>
      data.readingDate !== undefined ||
      data.timeSlot !== undefined ||
      data.glucoseValue !== undefined,
    { message: 'Please provide at least one field to update.' }
  );

export const readingIdParamSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: 'Reading ID must be a positive integer.' })
    .int('Reading ID must be a positive integer.')
    .positive('Reading ID must be a positive integer.'),
});

export const listReadingsQuerySchema = z.object({
  date: dateStringSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const reportQuerySchema = z.object({
  date: dateStringSchema,
});

export type CreateReadingInput = z.infer<typeof createReadingSchema>;
export type UpdateReadingInput = z.infer<typeof updateReadingSchema>;
export type ListReadingsQuery = z.infer<typeof listReadingsQuerySchema>;
