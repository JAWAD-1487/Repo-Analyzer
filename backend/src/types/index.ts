import { Request } from 'express';

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  statusCode: number;
  details?: any;
  retryAfter?: number;
}

// Repository Analysis Types
export interface AnalyzeRequest {
  repoUrl: string;
}

export interface AnalyzeResponse {
  projectSummary: string;
  repository: RepositoryInfo;
  treeStructure: TreeNode[];
  statistics: RepositoryStatistics;
  rawAIResponse: string;
  aiGenerated: boolean;
  warning?: string;
}

export interface RepositoryInfo {
  name: string;
  url: string;
  language: string;
  size: string;
}

export interface TreeNode {
  type: 'file' | 'folder';
  name: string;
  path: string;
  explanation: string;
  children?: TreeNode[];
  size?: number;
  extension?: string;
}

export interface RepositoryStatistics {
  totalFiles: number;
  totalFolders: number;
  languages: string[];
  totalSize: number;
}

// Git Service Types
export interface CloneOptions {
  url: string;
  destination: string;
  timeout: number;
}

export interface CloneResult {
  success: boolean;
  path: string;
  size: number;
}

// Scanner Service Types
export interface ScanOptions {
  rootPath: string;
  ignorePatterns: string[];
  maxDepth?: number;
}

export interface ScanResult {
  tree: TreeNode[];
  statistics: RepositoryStatistics;
  importantFiles: ImportantFile[];
}

export interface ImportantFile {
  name: string;
  path: string;
  content: string;
  type: string;
}

// AI Service Types
export interface AIAnalysisRequest {
  treeStructure: TreeNode[];
  importantFiles: ImportantFile[];
  repositoryInfo: RepositoryInfo;
}

export interface AIAnalysisResponse {
  projectSummary: string;
  treeStructure: TreeNode[];
  rawResponse: string;
}

export interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GroqChatRequest {
  messages: GroqMessage[];
  model: string;
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  stream?: boolean;
}

// Error Types
export enum ErrorCode {
  INVALID_URL = 'INVALID_URL',
  REPO_NOT_FOUND = 'REPO_NOT_FOUND',
  CLONE_TIMEOUT = 'CLONE_TIMEOUT',
  SIZE_LIMIT_EXCEEDED = 'SIZE_LIMIT_EXCEEDED',
  AI_RATE_LIMIT = 'AI_RATE_LIMIT',
  AI_QUOTA_EXCEEDED = 'AI_QUOTA_EXCEEDED',
  AI_AUTH_ERROR = 'AI_AUTH_ERROR',
  AI_MODEL_ERROR = 'AI_MODEL_ERROR',
  AI_TIMEOUT = 'AI_TIMEOUT',
  DISK_SPACE_ERROR = 'DISK_SPACE_ERROR',
  GIT_ERROR = 'GIT_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
}

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    public message: string,
    public statusCode: number = 500,
    public details?: any,
    public retryAfter?: number
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

// Express Request Extensions
export interface AuthenticatedRequest extends Request {
  user?: any;
  requestId?: string;
}

// Configuration Types
export interface EnvConfig {
  port: number;
  nodeEnv: string;
  groqApiKey: string;
  groqModel: string;
  frontendUrl: string;
  maxRepoSizeMB: number;
  cloneTimeoutMs: number;
  tempDir: string;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  logLevel: string;
  aiMaxRetries: number;
  aiRetryDelayMs: number;
  aiTimeoutMs: number;
  aiRequestsPerMinute: number;
  aiRequestsPerDay: number;
  aiTokensPerMinute: number;
}

// AI Rate Limiting Types
export interface AIRateLimitState {
  requestsThisMinute: number;
  requestsToday: number;
  tokensThisMinute: number;
  minuteResetTime: number;
  dayResetTime: number;
}

export interface TokenEstimate {
  estimatedTokens: number;
  canProceed: boolean;
  reason?: string;
}

// Utility Types
export interface FileStats {
  size: number;
  isDirectory: boolean;
  isFile: boolean;
  extension?: string;
}

export interface LanguageDetection {
  language: string;
  confidence: number;
  fileCount: number;
}

// Made with Bob

