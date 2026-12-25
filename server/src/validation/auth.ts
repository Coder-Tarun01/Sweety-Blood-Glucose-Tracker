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

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
