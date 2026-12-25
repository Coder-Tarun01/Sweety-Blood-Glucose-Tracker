import { Router } from 'express';
import { getEnv } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import {
  changePassword,
  getCurrentUser,
  loginUser,
  registerUser,
} from '../services/authService.js';
import {
  clearAuthCookies,
  ensureCsrfCookie,
  setAuthCookies,
} from '../utils/cookies.js';
import { getTodayDateString } from '../utils/dates.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
} from '../validation/auth.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const { user, token } = await registerUser(input);
    const csrfToken = setAuthCookies(res, token);
    const env = getEnv();

    res.status(201).json({
      user,
      csrfToken,
      timezone: env.APP_TIMEZONE,
      today: getTodayDateString(env.APP_TIMEZONE),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const { user, token } = await loginUser(input);
    const csrfToken = setAuthCookies(res, token);
    const env = getEnv();

    res.json({
      user,
      csrfToken,
      timezone: env.APP_TIMEZONE,
      today: getTodayDateString(env.APP_TIMEZONE),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (_req, res) => {
  clearAuthCookies(res);
  res.json({ message: 'Logged out successfully.' });
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getCurrentUser(req.user!.id);
    const csrfToken = ensureCsrfCookie(req, res);
    const env = getEnv();

    res.json({
      user,
      csrfToken,
      timezone: env.APP_TIMEZONE,
      today: getTodayDateString(env.APP_TIMEZONE),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const input = changePasswordSchema.parse(req.body);
    await changePassword(req.user!.id, input);
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});
