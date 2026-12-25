import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { getEnv } from './config/env.js';
import { csrfProtection } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/authRoutes.js';
import { healthRouter } from './routes/healthRoutes.js';
import { readingRouter } from './routes/readingRoutes.js';
import { reportRouter } from './routes/reportRoutes.js';
import { AppError } from './utils/errors.js';

export function createApp(): express.Express {
  const env = getEnv();
  const app = express();

  app.disable('x-powered-by');
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-site' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / non-browser requests (no Origin header)
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.CORS_ORIGINS.includes(origin) || env.NODE_ENV === 'test') {
          callback(null, true);
          return;
        }
        callback(
          new AppError(
            403,
            'Request origin is not allowed.',
            'CORS_ORIGIN_NOT_ALLOWED'
          )
        );
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());
  app.use(csrfProtection);

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/readings', readingRouter);
  app.use('/api/reports', reportRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
