import { Request, Response, NextFunction } from 'express';
import { AppError, ErrorCode, ApiResponse } from '../types';
import { logError } from '../utils/logger';

/**
 * Global error handling middleware
 * Catches all errors and formats them into consistent API responses
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Log the error
  logError('Error occurred', err, {
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  // Handle AppError instances
  if (err instanceof AppError) {
    const response: ApiResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        statusCode: err.statusCode,
        details: err.details,
        retryAfter: err.retryAfter,
      },
    };

    res.status(err.statusCode).json(response);
    return;
  }

  // Handle Zod validation errors
  if (err.name === 'ZodError') {
    const response: ApiResponse = {
      success: false,
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Validation failed',
        statusCode: 400,
        details: (err as any).errors,
      },
    };

    res.status(400).json(response);
    return;
  }

  // Handle generic errors
  const response: ApiResponse = {
    success: false,
    error: {
      code: ErrorCode.INTERNAL_ERROR,
      message: 'An unexpected error occurred',
      statusCode: 500,
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    },
  };

  res.status(500).json(response);
};

/**
 * 404 Not Found handler
 */
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const error = new AppError(
    ErrorCode.INTERNAL_ERROR,
    `Route ${req.method} ${req.path} not found`,
    404
  );
  next(error);
};

/**
 * Async handler wrapper to catch errors in async route handlers
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Made with Bob
