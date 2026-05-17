import { promises as fs } from 'fs';
import path from 'path';
import { config } from '../config/env.config';
import { logInfo, logError, logWarn } from '../utils/logger';
import { directoryExists } from '../utils/helpers';

/**
 * Cleanup Service
 * Handles cleanup of temporary directories and orphaned files
 */
export class CleanupService {
  private cleanupInterval: NodeJS.Timeout | null = null;
  private readonly maxAgeMs = 3600000; // 1 hour

  /**
   * Cleans up a specific directory
   */
  async cleanupDirectory(dirPath: string): Promise<void> {
    try {
      const exists = await directoryExists(dirPath);
      
      if (!exists) {
        logWarn(`Directory does not exist: ${dirPath}`);
        return;
      }

      logInfo(`Cleaning up directory: ${dirPath}`);
      await fs.rm(dirPath, { recursive: true, force: true });
      logInfo(`Directory cleaned up successfully: ${dirPath}`);
    } catch (error) {
      logError(`Failed to cleanup directory: ${dirPath}`, error);
      throw error;
    }
  }

  /**
   * Cleans up all temporary directories older than maxAge
   */
  async cleanupOldDirectories(): Promise<void> {
    try {
      const tempDirExists = await directoryExists(config.tempDir);
      
      if (!tempDirExists) {
        logInfo('Temp directory does not exist, skipping cleanup');
        return;
      }

      logInfo('Starting cleanup of old temporary directories');

      const entries = await fs.readdir(config.tempDir, { withFileTypes: true });
      let cleanedCount = 0;

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const dirPath = path.join(config.tempDir, entry.name);
          
          try {
            const stats = await fs.stat(dirPath);
            const ageMs = Date.now() - stats.mtimeMs;

            if (ageMs > this.maxAgeMs) {
              await this.cleanupDirectory(dirPath);
              cleanedCount++;
            }
          } catch (error) {
            logError(`Error checking directory age: ${dirPath}`, error);
          }
        }
      }

      logInfo(`Cleanup complete. Removed ${cleanedCount} old directories`);
    } catch (error) {
      logError('Failed to cleanup old directories', error);
    }
  }

  /**
   * Starts scheduled cleanup of old directories
   */
  startScheduledCleanup(intervalMs: number = 1800000): void {
    if (this.cleanupInterval) {
      logWarn('Scheduled cleanup already running');
      return;
    }

    logInfo(`Starting scheduled cleanup every ${intervalMs / 1000 / 60} minutes`);

    // Run initial cleanup
    this.cleanupOldDirectories();

    // Schedule periodic cleanup
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldDirectories();
    }, intervalMs);
  }

  /**
   * Stops scheduled cleanup
   */
  stopScheduledCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      logInfo('Scheduled cleanup stopped');
    }
  }

  /**
   * Cleans up all temporary directories (emergency cleanup)
   */
  async cleanupAll(): Promise<void> {
    try {
      const tempDirExists = await directoryExists(config.tempDir);
      
      if (!tempDirExists) {
        logInfo('Temp directory does not exist');
        return;
      }

      logInfo('Starting emergency cleanup of all temporary directories');

      const entries = await fs.readdir(config.tempDir, { withFileTypes: true });
      let cleanedCount = 0;

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const dirPath = path.join(config.tempDir, entry.name);
          
          try {
            await this.cleanupDirectory(dirPath);
            cleanedCount++;
          } catch (error) {
            logError(`Failed to cleanup directory: ${dirPath}`, error);
          }
        }
      }

      logInfo(`Emergency cleanup complete. Removed ${cleanedCount} directories`);
    } catch (error) {
      logError('Failed to perform emergency cleanup', error);
    }
  }

  /**
   * Gets statistics about temporary directories
   */
  async getCleanupStats(): Promise<{
    totalDirectories: number;
    oldDirectories: number;
    totalSize: number;
  }> {
    try {
      const tempDirExists = await directoryExists(config.tempDir);
      
      if (!tempDirExists) {
        return {
          totalDirectories: 0,
          oldDirectories: 0,
          totalSize: 0,
        };
      }

      const entries = await fs.readdir(config.tempDir, { withFileTypes: true });
      let totalDirectories = 0;
      let oldDirectories = 0;
      let totalSize = 0;

      for (const entry of entries) {
        if (entry.isDirectory()) {
          totalDirectories++;
          const dirPath = path.join(config.tempDir, entry.name);
          
          try {
            const stats = await fs.stat(dirPath);
            const ageMs = Date.now() - stats.mtimeMs;

            if (ageMs > this.maxAgeMs) {
              oldDirectories++;
            }

            // Calculate directory size
            totalSize += await this.getDirectorySize(dirPath);
          } catch (error) {
            logError(`Error getting stats for: ${dirPath}`, error);
          }
        }
      }

      return {
        totalDirectories,
        oldDirectories,
        totalSize,
      };
    } catch (error) {
      logError('Failed to get cleanup stats', error);
      return {
        totalDirectories: 0,
        oldDirectories: 0,
        totalSize: 0,
      };
    }
  }

  /**
   * Gets directory size recursively
   */
  private async getDirectorySize(dirPath: string): Promise<number> {
    let totalSize = 0;

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        if (entry.isDirectory()) {
          totalSize += await this.getDirectorySize(fullPath);
        } else {
          const stats = await fs.stat(fullPath);
          totalSize += stats.size;
        }
      }
    } catch (error) {
      logError(`Error calculating directory size: ${dirPath}`, error);
    }

    return totalSize;
  }
}

export const cleanupService = new CleanupService();

// Made with Bob
