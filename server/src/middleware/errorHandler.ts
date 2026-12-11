import type { NextFunction, Response } from 'express';
import crypto from 'node:crypto';
import { ApiError } from '../utils/apiError.js';
import type { AuthenticatedRequest } from './auth.js';

export function attachRequestId(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const id = crypto.randomUUID();
  req.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
}

export function notFoundHandler(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
}

export function errorHandler(
  err: unknown,
  req: AuthenticatedRequest,
  res: Response,
  _next: NextFunction
): void {
  const requestId = req.requestId || 'unknown';

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      requestId,
    });
    return;
  }

  // Handle Mongoose duplicate key or cast errors safely
  const errObj = err as { name?: string; code?: number; message?: string };
  if (errObj?.code === 11000) {
    res.status(409).json({
      success: false,
      message: 'A record with that unique value already exists.',
      code: 'DUPLICATE_RESOURCE',
      requestId,
    });
    return;
  }

  if (errObj?.name === 'CastError' || errObj?.name === 'ValidationError') {
    res.status(400).json({
      success: false,
      message: errObj.message || 'Invalid request data',
      code: 'VALIDATION_ERROR',
      requestId,
    });
    return;
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[${requestId}] Unhandled error:`, errObj?.message || err);
  }

  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred. Please try again.',
    code: 'INTERNAL_ERROR',
    requestId,
  });
}
