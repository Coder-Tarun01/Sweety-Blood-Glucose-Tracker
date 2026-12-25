import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
} from '../services/reportService.js';
import { reportQuerySchema } from '../validation/readings.js';

export const reportRouter = Router();

reportRouter.use(requireAuth);

reportRouter.get('/daily', async (req, res, next) => {
  try {
    const { date } = reportQuerySchema.parse(req.query);
    const report = await getDailyReport(req.user!.id, date);
    res.json(report);
  } catch (err) {
    next(err);
  }
});

reportRouter.get('/month-to-date', async (req, res, next) => {
  try {
    const { date } = reportQuerySchema.parse(req.query);
    const report = await getMonthToDateReport(req.user!.id, date);
    res.json(report);
  } catch (err) {
    next(err);
  }
});

reportRouter.get('/monthly', async (req, res, next) => {
  try {
    const { date } = reportQuerySchema.parse(req.query);
    const report = await getMonthlyReport(req.user!.id, date);
    res.json(report);
  } catch (err) {
    next(err);
  }
});
