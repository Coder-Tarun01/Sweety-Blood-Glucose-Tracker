import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, isPgError, type FieldErrors } from '../utils/errors.js';

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'The requested endpoint was not found.', 'NOT_FOUND'));
}

export function formatZodErrors(error: ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : 'form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    const fieldErrors = formatZodErrors(err);
    const firstMessage =
      err.issues[0]?.message ?? 'Please check the submitted information.';
    res.status(400).json({
      error: firstMessage,
      code: 'VALIDATION_ERROR',
      fieldErrors,
    });
    return;
  }

  // Handle malformed JSON body from express.json()
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({
      error: 'Malformed JSON request body.',
      code: 'INVALID_JSON',
    });
    return;
  }

  if (isPgError(err)) {
    if (err.code === '23505') {
      res.status(409).json({
        error: 'A conflicting record already exists.',
        code: 'CONFLICT',
      });
      return;
    }
    if (err.code === '23514' || err.code === '22P02') {
      res.status(400).json({
        error: 'Invalid data provided.',
        code: 'INVALID_INPUT',
      });
      return;
    }
  }

  console.error('Unhandled server error:', err);
  res.status(500).json({
    error: 'An unexpected server error occurred. Please try again later.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
