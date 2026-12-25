import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors.js';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/jwt.js';

export interface AuthenticatedUser {
  id: number;
  email: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token || typeof token !== 'string') {
    next(new AppError(401, 'Authentication required. Please log in.', 'UNAUTHORIZED'));
    return;
  }

  try {
    const payload = verifyAuthToken(token);
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      next(new AppError(401, 'Invalid session. Please log in again.', 'INVALID_TOKEN'));
      return;
    }
    req.user = {
      id: userId,
      email: payload.email,
    };
    next();
  } catch (err) {
    const isExpired =
      err instanceof Error && err.name === 'TokenExpiredError';
    next(
      new AppError(
        401,
        isExpired
          ? 'Your session has expired. Please log in again.'
          : 'Invalid or expired session. Please log in again.',
        isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'
      )
    );
  }
}
