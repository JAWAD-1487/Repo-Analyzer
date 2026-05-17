import dotenv from 'dotenv';
import { EnvConfig } from '../types';

dotenv.config();

const getEnvVariable = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Environment variable ${key} is required but not set`);
  }
  return value;
};

const getEnvNumber = (key: string, defaultValue: number): number => {
  const value = process.env[key];
  return value ? parseInt(value, 10) : defaultValue;
};

export const config: EnvConfig = {
  port: getEnvNumber('PORT', 5000),
  nodeEnv: getEnvVariable('NODE_ENV', 'development'),
  groqApiKey: getEnvVariable('GROQ_API_KEY'),
  groqModel: getEnvVariable('GROQ_MODEL', 'meta-llama/llama-4-scout-17b-16e-instruct'),
  frontendUrl: getEnvVariable('FRONTEND_URL', 'http://localhost:3000'),
  maxRepoSizeMB: getEnvNumber('MAX_REPO_SIZE_MB', 20),
  cloneTimeoutMs: getEnvNumber('CLONE_TIMEOUT_MS', 300000),
  tempDir: getEnvVariable('TEMP_DIR', './temp'),
  rateLimitWindowMs: getEnvNumber('RATE_LIMIT_WINDOW_MS', 3600000),
  rateLimitMaxRequests: getEnvNumber('RATE_LIMIT_MAX_REQUESTS', 10),
  logLevel: getEnvVariable('LOG_LEVEL', 'info'),
  aiMaxRetries: getEnvNumber('AI_MAX_RETRIES', 3),
  aiRetryDelayMs: getEnvNumber('AI_RETRY_DELAY_MS', 2000),
  aiTimeoutMs: getEnvNumber('AI_TIMEOUT_MS', 60000),
  aiRequestsPerMinute: getEnvNumber('AI_REQUESTS_PER_MINUTE', 30),
  aiRequestsPerDay: getEnvNumber('AI_REQUESTS_PER_DAY', 250),
  aiTokensPerMinute: getEnvNumber('AI_TOKENS_PER_MINUTE', 70000),
};

export const validateConfig = (): void => {
  const requiredVars = ['GROQ_API_KEY'];
  
  const missing = requiredVars.filter(varName => !process.env[varName]);
  
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please copy .env.example to .env and fill in the required values.'
    );
  }

  if (config.port < 1 || config.port > 65535) {
    throw new Error('PORT must be between 1 and 65535');
  }

  if (config.maxRepoSizeMB < 1) {
    throw new Error('MAX_REPO_SIZE_MB must be greater than 0');
  }

  if (config.cloneTimeoutMs < 1000) {
    throw new Error('CLONE_TIMEOUT_MS must be at least 1000ms');
  }

  console.log('✓ Environment configuration validated successfully');
};

// Made with Bob
