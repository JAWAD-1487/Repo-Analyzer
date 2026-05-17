import { Request, Response } from 'express';
import { gitService } from '../services/git.service';
import { scannerService } from '../services/scanner.service';
import { fileAnalyzerService } from '../services/fileAnalyzer.service';
import { aiService } from '../services/ai.service';
import { fallbackService } from '../services/fallback.service';
import { cleanupService } from '../services/cleanup.service';
import {
  ApiResponse,
  AnalyzeRequest,
  AnalyzeResponse,
  AppError,
  ErrorCode
} from '../types';
import { logInfo, logError, logWarn } from '../utils/logger';
import { formatBytes } from '../utils/helpers';

/**
 * Analyze Controller
 * Handles repository analysis requests
 */
export class AnalyzeController {
  /**
   * Analyzes a GitHub repository
   * POST /api/analyze
   */
  async analyzeRepository(req: Request, res: Response): Promise<void> {
    const { repoUrl } = req.body as AnalyzeRequest;
    let clonedPath: string | null = null;

    try {
      logInfo(`Starting analysis for repository: ${repoUrl}`);

      // Step 1: Clone repository
      logInfo('Step 1: Cloning repository...');
      const cloneResult = await gitService.cloneRepository(repoUrl);
      clonedPath = cloneResult.path;

      // Step 2: Scan directory structure
      logInfo('Step 2: Scanning directory structure...');
      const scanResult = await scannerService.scanDirectory(clonedPath);

      // Step 3: Analyze important files
      logInfo('Step 3: Analyzing important files...');
      const importantFiles = await fileAnalyzerService.analyzeRepository(
        clonedPath,
        scanResult.tree
      );

      // Step 4: Get repository info
      const repoInfo = gitService.getRepoInfo(repoUrl);
      const primaryLanguage = scannerService.getPrimaryLanguage(scanResult.statistics);
      const frameworks = fileAnalyzerService.detectFramework(importantFiles);

      const repositoryInfo = {
        name: repoInfo.repo,
        url: repoUrl,
        language: primaryLanguage,
        size: formatBytes(cloneResult.size),
        frameworks,
      };

      // Step 5: AI Analysis with Fallback
      logInfo('Step 5: Performing AI analysis...');
      let aiAnalysis;
      let usedFallback = false;

      try {
        aiAnalysis = await aiService.analyzeRepository({
          treeStructure: scanResult.tree,
          importantFiles,
          repositoryInfo,
        });

        // Check if AI response is empty or invalid
        if (!aiAnalysis.projectSummary || !aiAnalysis.treeStructure || aiAnalysis.treeStructure.length === 0) {
          logWarn('AI returned empty or invalid response, using fallback');
          throw new Error('Empty AI response');
        }
      } catch (aiError: any) {
        logWarn('AI analysis failed, using fallback system', {
          error: aiError.message,
          code: aiError.code,
        });

        // Use fallback for specific error types
        const shouldUseFallback = this.shouldUseFallback(aiError);

        if (shouldUseFallback) {
          usedFallback = true;
          aiAnalysis = await fallbackService.generateFallbackResponse(
            clonedPath,
            scanResult.tree,
            scanResult.statistics,
            repoInfo.repo
          );
        } else {
          // Re-throw non-fallback errors (auth errors, validation errors, etc.)
          throw aiError;
        }
      }

      // Step 6: Cleanup
      logInfo('Step 6: Cleaning up temporary files...');
      await cleanupService.cleanupDirectory(clonedPath);
      clonedPath = null;

      // Build response
      const response: ApiResponse<AnalyzeResponse> = {
        success: true,
        data: {
          aiGenerated: true,
          projectSummary: aiAnalysis.projectSummary,
          repository: repositoryInfo,
          treeStructure: aiAnalysis.treeStructure,
          statistics: scanResult.statistics,
          rawAIResponse: aiAnalysis.rawResponse,
        },
      };

      // Add warning if fallback was used
      if (usedFallback && response.data) {
        logWarn('Analysis completed using fallback system');
        response.data.warning = 'AI analysis unavailable. Generated automatic project structure with line counts.';
        response.data.aiGenerated = false
      }

      logInfo(`Analysis completed successfully for: ${repoUrl}`);
      res.status(200).json(response);
    } catch (error) {
      logError('Analysis failed', error);

      // Cleanup on error
      if (clonedPath) {
        try {
          await cleanupService.cleanupDirectory(clonedPath);
        } catch (cleanupError) {
          logError('Failed to cleanup after error', cleanupError);
        }
      }

      // Pass error to error handler middleware
      throw error;
    }
  }

  /**
   * Health check endpoint
   * GET /api/health
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    try {
      const cleanupStats = await cleanupService.getCleanupStats();

      const response = {
        success: true,
        data: {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          environment: process.env.NODE_ENV || 'development',
          tempDirectories: cleanupStats.totalDirectories,
          oldDirectories: cleanupStats.oldDirectories,
          tempStorageSize: formatBytes(cleanupStats.totalSize),
        },
      };

      res.status(200).json(response);
    } catch (error) {
      logError('Health check failed', error);
      
      const response = {
        success: false,
        data: {
          status: 'unhealthy',
          timestamp: new Date().toISOString(),
        },
      };

      res.status(503).json(response);
    }
  }

  /**
   * Get API information
   * GET /api/info
   */
  async getInfo(req: Request, res: Response): Promise<void> {
    const response = {
      success: true,
      data: {
        name: 'GitHub Repository Analyzer API',
        version: '1.0.0',
        description: 'AI-powered GitHub repository analyzer using Groq AI',
        endpoints: {
          analyze: 'POST /api/analyze',
          health: 'GET /api/health',
          info: 'GET /api/info',
        },
        limits: {
          maxRepoSizeMB: process.env.MAX_REPO_SIZE_MB || 500,
          rateLimitPerHour: process.env.RATE_LIMIT_MAX_REQUESTS || 10,
        },
      },
    };

    res.status(200).json(response);
  }

  /**
   * Determines if fallback should be used based on error type
   */
  private shouldUseFallback(error: any): boolean {
    // Use fallback for these error types
    if (error instanceof AppError) {
      const fallbackErrorCodes = [
        ErrorCode.AI_RATE_LIMIT,      // Rate limit exceeded
        ErrorCode.AI_QUOTA_EXCEEDED,  // Quota exceeded
        ErrorCode.AI_TIMEOUT,          // Request timeout
        ErrorCode.AI_MODEL_ERROR,      // Model errors (500, 502, 503)
      ];

      return fallbackErrorCodes.includes(error.code);
    }

    // Use fallback for timeout errors
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return true;
    }

    // Use fallback for empty/invalid responses
    if (error.message && error.message.includes('Empty AI response')) {
      return true;
    }

    // Don't use fallback for auth errors, validation errors, etc.
    return false;
  }
}

export const analyzeController = new AnalyzeController();

// Made with Bob

