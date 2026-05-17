import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AppError, ErrorCode } from '../types';
import { isValidGitHubUrl } from '../utils/helpers';

/**
 * Zod schema for analyze request
 */
export const analyzeRequestSchema = z.object({
  repoUrl: z
    .string()
    .min(1, 'Repository URL is required')
    .refine(isValidGitHubUrl, {
      message: 'Please provide a valid GitHub repository URL (e.g., https://github.com/username/repository)',
    }),
});

/**
 * Validates request body against a Zod schema
 */
export const validateRequest = (schema: z.ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const firstError = error.errors[0];
        throw new AppError(
          ErrorCode.VALIDATION_ERROR,
          firstError.message,
          400,
          error.errors
        );
      }
      next(error);
    }
  };
};

/**
 * Validates GitHub URL format
 */
export const validateGitHubUrl = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { repoUrl } = req.body;

  if (!repoUrl) {
    throw new AppError(
      ErrorCode.VALIDATION_ERROR,
      'Repository URL is required',
      400
    );
  }

  if (typeof repoUrl !== 'string') {
    throw new AppError(
      ErrorCode.VALIDATION_ERROR,
      'Repository URL must be a string',
      400
    );
  }

  if (!isValidGitHubUrl(repoUrl)) {
    throw new AppError(
      ErrorCode.INVALID_URL,
      'Please provide a valid GitHub repository URL (e.g., https://github.com/username/repository)',
      400
    );
  }

  next();
};

/**
 * Sanitizes request body to prevent injection attacks
 */
export const sanitizeRequest = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.body) {
    // Remove any potentially dangerous characters
    Object.keys(req.body).forEach((key) => {
      if (typeof req.body[key] === 'string') {
        // Trim whitespace
        req.body[key] = req.body[key].trim();
        
        // Remove null bytes
        req.body[key] = req.body[key].replace(/\0/g, '');
      }
    });
  }

  next();
};

// Made with Bob
