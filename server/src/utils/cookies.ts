import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { getEnv } from '../config/env.js';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from './jwt.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function generateCsrfToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export function setAuthCookies(res: Response, jwtToken: string): string {
  const env = getEnv();
  const csrfToken = generateCsrfToken();

  res.cookie(AUTH_COOKIE_NAME, jwtToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  });

  // Readable by frontend JS so it can send the matching X-CSRF-Token header
  // (double-submit cookie pattern).
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  });

  return csrfToken;
}

export function clearAuthCookies(res: Response): void {
  const env = getEnv();
  const baseOptions = {
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  };
  res.clearCookie(AUTH_COOKIE_NAME, { ...baseOptions, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...baseOptions, httpOnly: false });
}

export function ensureCsrfCookie(req: Request, res: Response): string {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  if (typeof existing === 'string' && existing.length >= 16) {
    return existing;
  }
  const env = getEnv();
  const token = generateCsrfToken();
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  });
  return token;
}
