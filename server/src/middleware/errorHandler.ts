import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError.js';

/**
 * Centralized Express error handler returning uniform `{ error, code, details? }` JSON.
 */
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
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  console.error('[Unhandled Error]', err);
  res.status(500).json({
    error: 'Something went wrong on the server. Please try again.',
    code: 'INTERNAL_ERROR',
  });
}
