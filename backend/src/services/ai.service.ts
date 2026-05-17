import Groq from 'groq-sdk';
import { config } from '../config/env.config';
import {
  AppError,
  ErrorCode,
  AIAnalysisRequest,
  AIAnalysisResponse,
  TreeNode,
  ImportantFile,
  AIRateLimitState,
  TokenEstimate
} from '../types';
import { logInfo, logError, logWarn } from '../utils/logger';
import { payloadOptimizerService } from './payloadOptimizer.service';

/**
 * AI Service with Strict Rate Limiting
 * Handles Groq AI API integration with token tracking and rate limits
 */
export class AIService {
  private groq: Groq;
  private rateLimitState: AIRateLimitState;

  constructor() {
    this.groq = new Groq({
      apiKey: config.groqApiKey,
    });

    // Initialize rate limit state
    this.rateLimitState = {
      requestsThisMinute: 0,
      requestsToday: 0,
      tokensThisMinute: 0,
      minuteResetTime: Date.now() + 60000,
      dayResetTime: Date.now() + 86400000,
    };

    // Start rate limit reset timers
    this.startRateLimitResetTimers();
  }

  /**
   * Starts timers to reset rate limits
   */
  private startRateLimitResetTimers(): void {
    // Reset per-minute counters
    setInterval(() => {
      this.rateLimitState.requestsThisMinute = 0;
      this.rateLimitState.tokensThisMinute = 0;
      this.rateLimitState.minuteResetTime = Date.now() + 60000;
      logInfo('Rate limit counters reset (per minute)');
    }, 60000);

    // Reset daily counter at midnight
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const msUntilMidnight = tomorrow.getTime() - now.getTime();

    setTimeout(() => {
      this.rateLimitState.requestsToday = 0;
      this.rateLimitState.dayResetTime = Date.now() + 86400000;
      logInfo('Rate limit counter reset (daily)');

      // Set up daily reset
      setInterval(() => {
        this.rateLimitState.requestsToday = 0;
        this.rateLimitState.dayResetTime = Date.now() + 86400000;
        logInfo('Rate limit counter reset (daily)');
      }, 86400000);
    }, msUntilMidnight);
  }

  /**
   * Estimates token count for a text string
   * Rough estimation: ~4 characters per token
   */
  private estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }

  /**
   * Checks if request can proceed based on rate limits
   */
  private checkRateLimits(estimatedTokens: number): TokenEstimate {
    // Check requests per minute
    if (this.rateLimitState.requestsThisMinute >= config.aiRequestsPerMinute) {
      return {
        estimatedTokens,
        canProceed: false,
        reason: 'Rate limit reached. Please wait before sending another request.',
      };
    }

    // Check requests per day
    if (this.rateLimitState.requestsToday >= config.aiRequestsPerDay) {
      return {
        estimatedTokens,
        canProceed: false,
        reason: 'Daily rate limit reached. Please try again tomorrow.',
      };
    }

    // Check tokens per minute
    if (this.rateLimitState.tokensThisMinute + estimatedTokens > config.aiTokensPerMinute) {
      return {
        estimatedTokens,
        canProceed: false,
        reason: 'Token rate limit reached. Please wait before sending another request.',
      };
    }

    return {
      estimatedTokens,
      canProceed: true,
    };
  }

  /**
   * Increments rate limit counters
   */
  private incrementRateLimits(tokensUsed: number): void {
    this.rateLimitState.requestsThisMinute++;
    this.rateLimitState.requestsToday++;
    this.rateLimitState.tokensThisMinute += tokensUsed;

    logInfo('Rate limit state updated', {
      requestsThisMinute: this.rateLimitState.requestsThisMinute,
      requestsToday: this.rateLimitState.requestsToday,
      tokensThisMinute: this.rateLimitState.tokensThisMinute,
    });
  }

  /**
   * Analyzes repository using Groq AI
   */
  async analyzeRepository(request: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    logInfo('Starting AI analysis');

    try {
      // Optimize payload to stay within 10k token limit
      const optimizationResult = payloadOptimizerService.optimizePayload(
        request.treeStructure,
        request.importantFiles,
        request.repositoryInfo
      );

      if (optimizationResult.wasOptimized) {
        logWarn(`Payload was optimized from estimated ${optimizationResult.totalTokens} tokens to fit within limit`);
      }

      // Build prompt with optimized data
      const prompt = this.buildPrompt(
        optimizationResult.optimizedTree,
        optimizationResult.optimizedFiles,
        request.repositoryInfo
      );

      // Estimate tokens
      const estimatedTokens = this.estimateTokens(prompt);
      logInfo(`Final estimated tokens: ${estimatedTokens}`);

      // Check rate limits BEFORE making request
      const rateLimitCheck = this.checkRateLimits(estimatedTokens);

      if (!rateLimitCheck.canProceed) {
        throw new AppError(
          ErrorCode.AI_RATE_LIMIT,
          rateLimitCheck.reason!,
          429
        );
      }

      // Call Groq AI with proper retry logic
      const response = await this.callGroqAPIWithRetry(prompt, estimatedTokens);


      logInfo('AI analysis completed successfully');

      return response;
    } catch (error) {
      logError('AI analysis failed', error);
      throw this.handleAIError(error);
    }
  }

  /**
   * Calls Groq AI API with retry logic (only for retryable errors)
   */
  private async callGroqAPIWithRetry(
    prompt: string,
    estimatedTokens: number
  ): Promise<AIAnalysisResponse> {
    let lastError: any;
    let retryCount = 0;

    while (retryCount <= config.aiMaxRetries) {
      try {
        const response = await this.callGroqAPI(prompt, estimatedTokens);
        return response;
      } catch (error: any) {
        lastError = error;

        // Check if error is retryable
        const isRetryable = this.isRetryableError(error);



        if (!isRetryable || retryCount >= config.aiMaxRetries) {
          throw error;
        }

        const status = error.status || error.statusCode;

        if (status == 429) {
          throw new AppError(
            ErrorCode.AI_RATE_LIMIT,
            'Please wait, AI api limit exceeded',
            429
          );
        }

        // Calculate delay with exponential backoff
        const delay = this.calculateRetryDelay(retryCount);
        logWarn(`Retrying AI request in ${delay}ms (attempt ${retryCount + 1}/${config.aiMaxRetries})`, {
          error: error.message,
          status: error.status,
        });

        await this.delay(delay);
        retryCount++;
      }
    }

    throw lastError;
  }

  /**
   * Determines if an error is retryable
   */
  private isRetryableError(error: any): boolean {
    const status = error.status || error.statusCode;

    // Only retry for these status codes
    const retryableStatuses = [
      429, // Too Many Requests
      498, // Flex Tier Capacity Exceeded
      500, // Internal Server Error
      502, // Bad Gateway
      503, // Service Unavailable
    ];

    return retryableStatuses.includes(status);
  }

  /**
   * Calculates retry delay with exponential backoff
   */
  private calculateRetryDelay(retryCount: number): number {
    const delays = [2000, 5000, 10000]; // 2s, 5s, 10s
    return delays[retryCount] || 10000;
  }

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Calls Groq AI API
   */
  private async callGroqAPI(prompt: string, estimatedTokens: number): Promise<AIAnalysisResponse> {
    try {
      // Increment rate limits BEFORE making request
      this.incrementRateLimits(estimatedTokens);

      const completion = await this.groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert software architect analyzing GitHub repositories. Provide concise, technical explanations.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        model: config.groqModel,
        temperature: 0.3,
        max_tokens: 8000,
        top_p: 1,
        stream: false,
      });

      const actualTokensUsed = completion.usage?.total_tokens || estimatedTokens;
      const tokenDifference = actualTokensUsed - estimatedTokens;

      if (tokenDifference !== 0) {
        this.rateLimitState.tokensThisMinute += tokenDifference;
      }

      const responseText = completion.choices[0]?.message?.content;

      if (!responseText) {
        throw new AppError(
          ErrorCode.AI_MODEL_ERROR,
          'AI service returned empty response',
          500
        );
      }

      // Parse AI response
      return this.parseAIResponse(responseText);
    } catch (error: any) {
      // Handle specific Groq API errors
      throw this.handleGroqAPIError(error);
    }
  }

  /**
   * Handles Groq API specific errors
   */
  private handleGroqAPIError(error: any): AppError {
    const status = error.status || error.statusCode || 500;
    const message = error.message || 'Unknown error';

    // 400 Bad Request - Do NOT retry
    if (status === 400) {
      if (message.includes('reduce the length')) {
        return new AppError(
          ErrorCode.AI_MODEL_ERROR,
          'Bad Request: Please reduce the length of the messages or completion.',
          400,
          message
        );
      }
      return new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'Bad Request: Invalid request format.',
        400,
        message
      );
    }

    // 401 Unauthorized - Do NOT retry
    if (status === 401) {
      return new AppError(
        ErrorCode.AI_AUTH_ERROR,
        'AI service authentication failed. Please contact support.',
        401,
        message
      );
    }

    // 403 Forbidden - Do NOT retry
    if (status === 403) {
      return new AppError(
        ErrorCode.AI_AUTH_ERROR,
        'AI service access forbidden. Please contact support.',
        403,
        message
      );
    }

    // 404 Not Found - Do NOT retry
    if (status === 404) {
      return new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'AI model not found. Please contact support.',
        404,
        message
      );
    }

    // 413 Request Entity Too Large - Do NOT retry
    if (status === 413) {
      return new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'Request too large. Please reduce repository size or content.',
        413,
        message
      );
    }

    // 422 Unprocessable Entity - Do NOT retry
    if (status === 422) {
      return new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'Unprocessable request. Please try a different repository.',
        422,
        message
      );
    }

    // 424 Failed Dependency - Retry if dependency becomes available
    if (status === 424) {
      return new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'AI service dependency failed. Please try again.',
        424,
        message
      );
    }

    // 429 Too Many Requests - Retry with backoff
    if (status === 429) {
      return new AppError(
        ErrorCode.AI_RATE_LIMIT,
        'Too many requests. Please wait and try again.',
        429,
        message,
        60
      );
    }

    // 498 Flex Tier Capacity Exceeded - Retry with backoff
    if (status === 498) {
      return new AppError(
        ErrorCode.AI_RATE_LIMIT,
        'AI service capacity exceeded. Please try again in a moment.',
        498,
        message
      );
    }

    // 499 Request Cancelled - Do NOT retry
    if (status === 499) {
      return new AppError(
        ErrorCode.AI_TIMEOUT,
        'Request was cancelled.',
        499,
        message
      );
    }

    // 500 Internal Server Error - Retry
    if (status === 500) {
      return new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'AI service internal error. Please try again.',
        500,
        message
      );
    }

    // 502 Bad Gateway - Retry
    if (status === 502) {
      return new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'AI service gateway error. Please try again.',
        502,
        message
      );
    }

    // 503 Service Unavailable - Retry
    if (status === 503) {
      return new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'AI service temporarily unavailable. Please try again.',
        503,
        message
      );
    }

    // 206 Partial Content - Validate and retry once if needed
    if (status === 206) {
      return new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'Partial response received. Please try again.',
        206,
        message
      );
    }

    // Timeout errors
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new AppError(
        ErrorCode.AI_TIMEOUT,
        'AI analysis timed out. Please try again.',
        504,
        message
      );
    }

    // Default error
    return new AppError(
      ErrorCode.AI_MODEL_ERROR,
      'AI service error. Please try again.',
      status,
      message
    );
  }

  /**
   * Builds the prompt for Groq AI
   */
  private buildPrompt(
    treeStructure: TreeNode[],
    importantFiles: ImportantFile[],
    repositoryInfo: any
  ): string {
    const treeText = this.generateTreeText(treeStructure);
    const filesText = this.generateFilesText(importantFiles);

    return `
You are analyzing a GitHub repository for a code intelligence system.

REPOSITORY INFORMATION:
Name: ${repositoryInfo.name}
URL: ${repositoryInfo.url}

DIRECTORY STRUCTURE (TRUNCATED VIEW):
${treeText}

IMPORTANT FILES (HIGH PRIORITY CONTEXT):
${filesText}

────────────────────────────────────
CRITICAL CONSTRAINTS:
- If repository is large, analyze only the MOST IMPORTANT parts
- Do NOT include full tree if it is too large
- Maximum 120 nodes in output treeStructure
- Maximum depth: 4 levels
- Each explanation must be max 10 words
- Ignore node_modules, dist, build, .git, lock files
────────────────────────────────────

TASK:
1. Write a 2–3 sentence project summary
2. Identify main purpose, architecture, and technologies
3. Provide simplified tree with explanations
4. Keep output compact and safe for JSON parsing

────────────────────────────────────

IMPORTANT OUTPUT RULES:
- Return ONLY valid JSON
- No markdown
- No explanations outside JSON
- No code blocks
- No trailing commas
- Must be fully parsable by JSON.parse()

REQUIRED FORMAT:
{
  "projectSummary": "2–3 sentence description",
  "treeStructure": [
    {
      "type": "folder",
      "name": "string",
      "path": "string",
      "explanation": "max 10 words",
      "children": []
    },
    {
      "type": "file",
      "name": "string",
      "path": "string",
      "explanation": "max 10 words"
    }
  ]
}
`;
  }

  /**
   * Generates text representation of tree structure
   */
  private generateTreeText(tree: TreeNode[], indent: string = ''): string {
    let text = '';

    for (let i = 0; i < tree.length; i++) {
      const node = tree[i];
      const isLast = i === tree.length - 1;
      const prefix = isLast ? '└── ' : '├── ';
      const childIndent = indent + (isLast ? '    ' : '│   ');

      text += `${indent}${prefix}${node.name}\n`;

      if (node.children && node.children.length > 0) {
        text += this.generateTreeText(node.children, childIndent);
      }
    }

    return text;
  }

  /**
   * Generates text representation of important files
   */
  private generateFilesText(files: ImportantFile[]): string {
    if (files.length === 0) {
      return '';
    }

    let text = 'IMPORTANT FILES CONTENT:\n\n';

    for (const file of files) {
      text += `--- ${file.name} ---\n`;
      text += `${file.content}\n\n`;
    }

    return text;
  }

  /**
   * Parses AI response and validates structure
   */
  private parseAIResponse(responseText: string): AIAnalysisResponse {
    try {
      // Extract JSON from response (handle markdown code blocks)
      let jsonText = responseText.trim();

      // Remove markdown code blocks if present
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      }

      // console.log(jsonText);

      const parsed = JSON.parse(jsonText);

      // Validate response structure
      if (!parsed.projectSummary || !parsed.treeStructure) {
        throw new AppError(
          ErrorCode.AI_MODEL_ERROR,
          'AI returned invalid response structure',
          500,
          'Missing projectSummary or treeStructure in AI response'
        );
      }

      // Validate that treeStructure is not empty
      if (!Array.isArray(parsed.treeStructure) || parsed.treeStructure.length === 0) {
        throw new AppError(
          ErrorCode.AI_MODEL_ERROR,
          'AI returned empty tree structure',
          500,
          'treeStructure is empty or not an array'
        );
      }

      return {
        projectSummary: parsed.projectSummary,
        treeStructure: parsed.treeStructure,
        rawResponse: responseText,
      };

    } catch (error) {
      logError('Failed to parse AI response', error);

      // Re-throw AppError as-is
      if (error instanceof AppError) {
        throw error;
      }

      // Throw parsing error as AppError
      throw new AppError(
        ErrorCode.AI_MODEL_ERROR,
        'Failed to parse AI response',
        500,
        error instanceof Error ? error.message : 'Unknown parsing error'
      );
    }
  }

  /**
   * Handles AI-specific errors
   */
  private handleAIError(error: any): AppError {
    if (error instanceof AppError) {
      return error;
    }

    logError('Unexpected AI error', error);

    return new AppError(
      ErrorCode.AI_MODEL_ERROR,
      'AI analysis failed. Please try again.',
      500,
      error.message
    );
  }

  /**
   * Gets current rate limit state
   */
  getRateLimitState(): AIRateLimitState {
    return { ...this.rateLimitState };
  }

  /**
   * Validates API key
   */
  async validateAPIKey(): Promise<boolean> {
    try {
      await this.groq.chat.completions.create({
        messages: [{ role: 'user', content: 'test' }],
        model: config.groqModel,
        max_tokens: 5,
      });
      return true;
    } catch (error) {
      return false;
    }
  }
}

export const aiService = new AIService();

// Made with Bob
