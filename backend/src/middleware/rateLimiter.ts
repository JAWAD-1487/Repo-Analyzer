import rateLimit from 'express-rate-limit';
import { config } from '../config/env.config';
import { ErrorCode, ApiResponse } from '../types';
import { Request, Response } from 'express';

/**
 * Rate limiter middleware to prevent abuse
 * Limits requests per IP address
 */
export const rateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: ErrorCode.AI_RATE_LIMIT,
      message: 'Too many requests. Please try again later.',
      statusCode: 429,
    },
  } as ApiResponse,
  handler: (req: Request, res: Response) => {
    const retryAfter = Math.ceil(config.rateLimitWindowMs / 1000);
    
    const response: ApiResponse = {
      success: false,
      error: {
        code: ErrorCode.AI_RATE_LIMIT,
        message: `Too many requests from this IP. Please try again in ${Math.ceil(retryAfter / 60)} minutes.`,
        statusCode: 429,
        retryAfter,
      },
    };

    res.status(429).json(response);
  },
  skip: (req: Request) => {
    // Skip rate limiting for health check endpoint
    return req.path === '/health';
  },
});

/**
 * Stricter rate limiter for analyze endpoint
 */
export const analyzeRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: Math.floor(config.rateLimitMaxRequests / 2),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    const retryAfter = Math.ceil(config.rateLimitWindowMs / 1000);
    
    const response: ApiResponse = {
      success: false,
      error: {
        code: ErrorCode.AI_RATE_LIMIT,
        message: `Analysis rate limit exceeded. Please try again in ${Math.ceil(retryAfter / 60)} minutes.`,
        statusCode: 429,
        retryAfter,
      },
    };

    res.status(429).json(response);
  },
});

// Made with Bob
