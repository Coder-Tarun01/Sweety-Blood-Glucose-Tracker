import type { Request, Response, NextFunction } from 'express';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
} from '../utils/jwt.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Defense-in-depth CSRF protection for cookie-authenticated state-changing requests:
 * 1. Validates Origin header (when present) against allowed CORS origins.
 * 2. Requires matching double-submit CSRF cookie + X-CSRF-Token header when an auth
 *    cookie is present on mutating requests (except login/register).
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const env = getEnv();
  const origin = req.headers.origin;
  if (origin) {
    const allowed =
      env.CORS_ORIGINS.includes(origin) ||
      env.NODE_ENV === 'test';
    if (!allowed) {
      next(new AppError(403, 'Request origin is not allowed.', 'CSRF_ORIGIN_MISMATCH'));
      return;
    }
  }

  // Skip double-submit header requirement for unauthenticated auth entry points
  // (login/register) so users can sign in cleanly even on a fresh browser session.
  const path = req.path;
  if (path === '/api/auth/login' || path === '/api/auth/register') {
    next();
    return;
  }

  const hasAuthCookie = typeof req.cookies?.[AUTH_COOKIE_NAME] === 'string';
  if (!hasAuthCookie) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfHeader = req.headers[CSRF_HEADER_NAME];
  const headerValue = Array.isArray(csrfHeader) ? csrfHeader[0] : csrfHeader;

  if (
    typeof csrfCookie !== 'string' ||
    typeof headerValue !== 'string' ||
    csrfCookie.length < 16 ||
    csrfCookie !== headerValue
  ) {
    next(
      new AppError(
        403,
        'Invalid or missing CSRF token. Please refresh the page and try again.',
        'CSRF_INVALID'
      )
    );
    return;
  }

  next();
}
