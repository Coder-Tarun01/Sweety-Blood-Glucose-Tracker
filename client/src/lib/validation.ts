import { z } from 'zod';
import {
  GLUCOSE_MAX,
  GLUCOSE_MIN,
  TIME_SLOTS,
  VALIDATION_MESSAGES,
} from '../constants/glucose';
import { isValidDateString } from './dates';

export const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
});

export const registerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(120, 'Name must be 120 characters or fewer.'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .email('Please enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(72, 'Password must be 72 characters or fewer.'),
});

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Please enter your current password.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters.')
      .max(72, 'New password must be 72 characters or fewer.'),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New passwords do not match.',
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password.',
  });

export function validateGlucoseValueInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return VALIDATION_MESSAGES.glucoseRequired;
  }
  if (!/^-?\d+$/.test(trimmed)) {
    return VALIDATION_MESSAGES.glucoseRange;
  }
  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < GLUCOSE_MIN || num > GLUCOSE_MAX) {
    return VALIDATION_MESSAGES.glucoseRange;
  }
  return null;
}

export const readingFormSchema = z.object({
  readingDate: z
    .string()
    .trim()
    .refine(isValidDateString, { message: VALIDATION_MESSAGES.invalidDate }),
  timeSlot: z.enum(TIME_SLOTS, {
    errorMap: () => ({ message: VALIDATION_MESSAGES.invalidSlot }),
  }),
  glucoseValue: z.string(),
});
