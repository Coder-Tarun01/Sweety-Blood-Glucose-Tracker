import jwt, { type SignOptions } from 'jsonwebtoken';
import { getEnv } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'sweety_token';
export const CSRF_COOKIE_NAME = 'sweety_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export interface AuthTokenPayload {
  sub: string;
  email: string;
}

export function signAuthToken(userId: number, email: string): string {
  const env = getEnv();
  const payload: AuthTokenPayload = {
    sub: String(userId),
    email,
  };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    algorithm: 'HS256',
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const env = getEnv();
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  });
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.email !== 'string'
  ) {
    throw new Error('Malformed token payload');
  }
  return {
    sub: decoded.sub,
    email: decoded.email,
  };
}
