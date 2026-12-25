import { Router } from 'express';
import { getEnv } from '../config/env.js';
import { query } from '../db/pool.js';
import { getTodayDateString } from '../utils/dates.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  const env = getEnv();
  try {
    await query('SELECT 1');
    res.json({
      status: 'ok',
      database: 'connected',
      timezone: env.APP_TIMEZONE,
      today: getTodayDateString(env.APP_TIMEZONE),
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});
