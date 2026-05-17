import simpleGit, { SimpleGit, GitError } from 'simple-git';
import path from 'path';
import { promises as fs } from 'fs';
import { AppError, ErrorCode, CloneOptions, CloneResult } from '../types';
import { config } from '../config/env.config';
import { getDirectorySize, ensureDirectory, generateTempDirName } from '../utils/helpers';
import { logInfo, logError } from '../utils/logger';

/**
 * Git Service
 * Handles repository cloning and validation
 */
export class GitService {
  private git: SimpleGit;

  constructor() {
    this.git = simpleGit();
  }

  /**
   * Checks repository size using GitHub API before cloning
   */
  async checkRepositorySize(repoUrl: string): Promise<number> {
    try {
      const { owner, repo } = this.getRepoInfo(repoUrl);

      // Call GitHub API to get repository info
      const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`,
        {
          headers: {
            'Accept': 'application/vnd.github+json',
            'User-Agent': 'repo-analyzer'
          }
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          throw new AppError(
            ErrorCode.REPO_NOT_FOUND,
            'Repository not found or is private. Please check the URL.',
            404
          );
        }
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data = await response.json() as { size: number };
      const sizeKB = data.size; // GitHub returns size in KB
      const sizeMB = sizeKB / 1024;

      logInfo(`Repository size from GitHub API: ${sizeMB.toFixed(2)} MB`);

      return sizeMB;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logError('Failed to check repository size via GitHub API', error);
      // If API check fails, we'll proceed with cloning and check size after
      return 0;
    }
  }

  /**
   * Clones a GitHub repository to a temporary directory
   */
  async cloneRepository(repoUrl: string): Promise<CloneResult> {
    const tempDirName = generateTempDirName();
    const destination = path.join(config.tempDir, tempDirName);

    try {

      // Check repository size BEFORE cloning
      const estimatedSizeMB = await this.checkRepositorySize(repoUrl);

      if (estimatedSizeMB > 0 && estimatedSizeMB > config.maxRepoSizeMB) {
        throw new AppError(
          ErrorCode.SIZE_LIMIT_EXCEEDED,
          `Repository size exceeds the 20 MB limit.`,
          413
        );
      }

      logInfo(`Starting repository clone: ${repoUrl}`);
      // Ensure temp directory exists
      await ensureDirectory(config.tempDir);

      // Clone with timeout and depth limit
      const cloneOptions: string[] = [
        '--depth', '1', // Shallow clone for faster cloning
        '--single-branch', // Only clone default branch
      ];

      // Set timeout for clone operation
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new AppError(
            ErrorCode.CLONE_TIMEOUT,
            'Repository cloning timed out. Please try a smaller repository.',
            408
          ));
        }, config.cloneTimeoutMs);
      });

      // Perform clone with timeout
      const clonePromise = this.git.clone(repoUrl, destination, cloneOptions);

      await Promise.race([clonePromise, timeoutPromise]);

      logInfo(`Repository cloned successfully to: ${destination}`);

      // Check repository size
      const size = await getDirectorySize(destination);
      const sizeMB = size / (1024 * 1024);

      if (sizeMB > config.maxRepoSizeMB) {
        // Cleanup oversized repository
        await this.cleanup(destination);

        throw new AppError(
          ErrorCode.SIZE_LIMIT_EXCEEDED,
          `Repository size exceeds the 20 MB limit.`,
          413
        );
      }

      logInfo(`Repository size: ${sizeMB.toFixed(2)} MB`);

      return {
        success: true,
        path: destination,
        size,
      };
    } catch (error) {
      // Cleanup on error
      try {
        await this.cleanup(destination);
      } catch (cleanupError) {
        logError('Failed to cleanup after clone error', cleanupError);
      }

      // Handle specific Git errors
      if (error instanceof AppError) {
        throw error;
      }

      const gitError = error as GitError;

      if (gitError.message?.includes('not found') || gitError.message?.includes('404')) {
        throw new AppError(
          ErrorCode.REPO_NOT_FOUND,
          'Repository not found or is private. Please check the URL.',
          404
        );
      }

      if (gitError.message?.includes('authentication') || gitError.message?.includes('403')) {
        throw new AppError(
          ErrorCode.REPO_NOT_FOUND,
          'Repository is private or requires authentication.',
          403
        );
      }

      logError('Git clone error', error);

      throw new AppError(
        ErrorCode.GIT_ERROR,
        'Failed to clone repository. Please check the URL and try again.',
        500,
        gitError.message
      );
    }
  }

  /**
   * Validates if a URL is a valid GitHub repository
   */
  async validateRepository(repoUrl: string): Promise<boolean> {
    try {
      // Use git ls-remote to check if repository exists without cloning
      await this.git.listRemote([repoUrl]);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Cleans up a cloned repository directory
   */
  async cleanup(repoPath: string): Promise<void> {
    try {
      logInfo(`Cleaning up repository: ${repoPath}`);
      await fs.rm(repoPath, { recursive: true, force: true });
      logInfo(`Repository cleaned up successfully: ${repoPath}`);
    } catch (error) {
      logError(`Failed to cleanup repository: ${repoPath}`, error);
      throw new AppError(
        ErrorCode.INTERNAL_ERROR,
        'Failed to cleanup temporary files',
        500
      );
    }
  }

  /**
   * Gets repository information from URL
   */
  getRepoInfo(repoUrl: string): { owner: string; repo: string } {
    const match = repoUrl.match(/github\.com\/([\w-]+)\/([\w.-]+)/);
    if (!match) {
      throw new AppError(
        ErrorCode.INVALID_URL,
        'Invalid GitHub repository URL format',
        400
      );
    }

    return {
      owner: match[1],
      repo: match[2].replace(/\.git$/, ''),
    };
  }
}

export const gitService = new GitService();

// Made with Bob
