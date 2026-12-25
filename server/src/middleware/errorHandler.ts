import type { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { AppError } from '../utils/AppError.js';
import { summarizeSafeError } from '../utils/logRedactor.js';

/**
 * Centralized Express error handler returning uniform `{ error, code, details? }` JSON.
 * Never leaks stack traces, env variable names, or raw upstream credentials.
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

  // Handle Multer upload errors cleanly without exposing internal stack traces
  if (err instanceof MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        error: 'Uploaded audio file is too large. Maximum size is 5 MB.',
        code: 'FILE_TOO_LARGE',
      });
      return;
    }
    res.status(400).json({
      error: 'Invalid audio upload. Please upload a supported audio clip.',
      code: 'INVALID_UPLOAD',
    });
    return;
  }

  // Handle malformed JSON payloads cleanly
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

  // Handle oversized body-parser payloads
  if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: string }).type === 'entity.too.large'
  ) {
    res.status(413).json({
      error: 'Request payload is too large.',
      code: 'PAYLOAD_TOO_LARGE',
    });
    return;
  }

  console.error('[Unhandled Error]', summarizeSafeError(err));
  res.status(500).json({
    error: 'Something went wrong on the server. Please try again.',
    code: 'INTERNAL_ERROR',
  });
}
