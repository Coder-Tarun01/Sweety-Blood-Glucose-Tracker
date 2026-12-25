import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  createReading,
  deleteReading,
  getReadingById,
  listReadings,
  updateReading,
} from '../services/readingService.js';
import {
  createReadingSchema,
  listReadingsQuerySchema,
  readingIdParamSchema,
  updateReadingSchema,
} from '../validation/readings.js';

export const readingRouter = Router();

readingRouter.use(requireAuth);

readingRouter.get('/', async (req, res, next) => {
  try {
    const queryParams = listReadingsQuerySchema.parse(req.query);
    const result = await listReadings(req.user!.id, queryParams);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

readingRouter.post('/', async (req, res, next) => {
  try {
    const input = createReadingSchema.parse(req.body);
    const reading = await createReading(req.user!.id, input);
    res.status(201).json({ reading });
  } catch (err) {
    next(err);
  }
});

readingRouter.get('/:id', async (req, res, next) => {
  try {
    const { id } = readingIdParamSchema.parse(req.params);
    const reading = await getReadingById(req.user!.id, id);
    res.json({ reading });
  } catch (err) {
    next(err);
  }
});

readingRouter.patch('/:id', async (req, res, next) => {
  try {
    const { id } = readingIdParamSchema.parse(req.params);
    const input = updateReadingSchema.parse(req.body);
    const reading = await updateReading(req.user!.id, id, input);
    res.json({ reading });
  } catch (err) {
    next(err);
  }
});

readingRouter.delete('/:id', async (req, res, next) => {
  try {
    const { id } = readingIdParamSchema.parse(req.params);
    await deleteReading(req.user!.id, id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
