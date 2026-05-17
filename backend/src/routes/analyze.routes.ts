import { Router } from 'express';
import { analyzeController } from '../controllers/analyze.controller';
import { asyncHandler } from '../middleware/errorHandler';
import { validateRequest, analyzeRequestSchema, sanitizeRequest } from '../middleware/validator';
import { analyzeRateLimiter } from '../middleware/rateLimiter';

const router = Router();

/**
 * POST /api/analyze
 * Analyzes a GitHub repository
 * 
 * Request body:
 * {
 *   "repoUrl": "https://github.com/username/repository"
 * }
 */
router.post(
  '/analyze',
  analyzeRateLimiter,
  sanitizeRequest,
  validateRequest(analyzeRequestSchema),
  asyncHandler(analyzeController.analyzeRepository.bind(analyzeController))
);

/**
 * GET /api/health
 * Health check endpoint
 */
router.get(
  '/health',
  asyncHandler(analyzeController.healthCheck.bind(analyzeController))
);

/**
 * GET /api/info
 * API information endpoint
 */
router.get(
  '/info',
  asyncHandler(analyzeController.getInfo.bind(analyzeController))
);

export default router;

// Made with Bob
