import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { AppError } from '../utils/AppError.js';

/**
 * Reusable Zod request body validation middleware.
 * Parses and normalizes `req.body`, forwarding structured 400 errors on failure.
 */
export function validateBody(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(
        new AppError(
          'Invalid request payload.',
          400,
          'VALIDATION_ERROR',
          result.error.flatten().fieldErrors
        )
      );
    }
    req.body = result.data;
    return next();
  };
}
