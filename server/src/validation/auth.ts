import { z } from 'zod';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Please enter your name.' })
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(120, 'Name must be 120 characters or fewer.'),
  email: z
    .string({ required_error: 'Please enter your email address.' })
    .trim()
    .email('Please enter a valid email address.')
    .max(255, 'Email address is too long.')
    .transform(normalizeEmail),
  password: z
    .string({ required_error: 'Please enter a password.' })
    .min(8, 'Password must be at least 8 characters.')
    .max(72, 'Password must be 72 characters or fewer.'),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Please enter your email address.' })
    .trim()
    .email('Please enter a valid email address.')
    .transform(normalizeEmail),
  password: z
    .string({ required_error: 'Please enter your password.' })
    .min(1, 'Please enter your password.'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: 'Please enter your current password.' })
      .min(1, 'Please enter your current password.'),
    newPassword: z
      .string({ required_error: 'Please enter a new password.' })
      .min(8, 'New password must be at least 8 characters.')
      .max(72, 'New password must be 72 characters or fewer.'),
    confirmPassword: z
      .string({ required_error: 'Please confirm your new password.' })
      .min(1, 'Please confirm your new password.')
      .optional(),
  })
  .refine(
    (data) =>
      data.confirmPassword === undefined ||
      data.newPassword === data.confirmPassword,
    {
      path: ['confirmPassword'],
      message: 'New passwords do not match.',
    }
  )
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password.',
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
