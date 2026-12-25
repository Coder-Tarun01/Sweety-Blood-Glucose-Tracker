import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load server/.env first if present, then root .env without overwriting existing vars.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  APP_TIMEZONE: z.string().min(1).default('UTC').refine((tz) => {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, 'APP_TIMEZONE must be a valid IANA timezone identifier (e.g., UTC, Asia/Kolkata)'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  TEST_DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DEMO_USER_NAME: z.string().default('Maya Demo'),
  DEMO_USER_EMAIL: z.string().email().default('demo@sweety.local'),
  DEMO_USER_PASSWORD: z.string().min(8).default('DemoPass123!'),
});

export type AppEnv = Omit<z.infer<typeof envSchema>, 'COOKIE_SECURE'> & {
  COOKIE_SECURE: boolean;
  CORS_ORIGINS: string[];
};

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  const data = parsed.data;
  const cookieSecure = data.COOKIE_SECURE ?? data.NODE_ENV === 'production';
  const corsOrigins = data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (data.NODE_ENV === 'production' && data.JWT_SECRET.includes('replace-with-a-long')) {
    throw new Error('JWT_SECRET must be replaced with a real secret in production.');
  }

  cachedEnv = {
    ...data,
    COOKIE_SECURE: cookieSecure,
    CORS_ORIGINS: corsOrigins,
  };
  return cachedEnv;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = null;
}
