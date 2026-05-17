import { ImportantFile, TreeNode } from '../types';
import { logInfo, logWarn } from '../utils/logger';

/**
 * Payload Optimizer Service
 * Optimizes request payload to stay within token limits
 */
export class PayloadOptimizerService {
  private readonly MAX_REQUEST_TOKENS = 10000;
  private readonly CHARS_PER_TOKEN = 4; // Rough estimation

  /**
   * Estimates token count for text
   */
  private estimateTokens(text: string): number {
    return Math.ceil(text.length / this.CHARS_PER_TOKEN);
  }

  /**
   * Ranks files by importance
   */
  private rankFilesByImportance(files: ImportantFile[]): ImportantFile[] {
    const importanceScores: Map<string, number> = new Map([
      ['documentation', 10],
      ['dependencies', 9],
      ['configuration', 7],
      ['container', 6],
      ['build', 5],
      ['linting', 3],
      ['formatting', 3],
      ['git', 2],
      ['environment', 4],
      ['license', 1],
      ['other', 2],
    ]);

    return files.sort((a, b) => {
      const scoreA = importanceScores.get(a.type) || 0;
      const scoreB = importanceScores.get(b.type) || 0;
      return scoreB - scoreA;
    });
  }

  /**
   * Truncates file content to specified length
   */
  private truncateContent(content: string, maxChars: number): string {
    if (content.length <= maxChars) {
      return content;
    }
    return content.substring(0, maxChars) + '\n... [truncated]';
  }

  /**
   * Compresses tree structure by removing deep nesting
   */
  private compressTree(tree: TreeNode[], maxDepth: number, currentDepth: number = 0): TreeNode[] {
    if (currentDepth >= maxDepth) {
      return [];
    }

    return tree.map(node => {
      if (node.type === 'folder' && node.children) {
        return {
          ...node,
          children: this.compressTree(node.children, maxDepth, currentDepth + 1),
        };
      }
      return node;
    });
  }

  /**
   * Generates tree text with token limit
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
   * Optimizes payload to fit within token limit
   */
  optimizePayload(
    treeStructure: TreeNode[],
    importantFiles: ImportantFile[],
    repositoryInfo: any
  ): {
    optimizedTree: TreeNode[];
    optimizedFiles: ImportantFile[];
    totalTokens: number;
    wasOptimized: boolean;
  } {
    logInfo('Starting payload optimization');

    // Initial token calculation
    let treeText = this.generateTreeText(treeStructure);
    let filesText = this.generateFilesText(importantFiles);
    let repoInfoText = this.generateRepoInfoText(repositoryInfo);
    
    let totalTokens = this.estimateTokens(treeText + filesText + repoInfoText);
    
    logInfo(`Initial payload tokens: ${totalTokens}`);

    if (totalTokens <= this.MAX_REQUEST_TOKENS) {
      return {
        optimizedTree: treeStructure,
        optimizedFiles: importantFiles,
        totalTokens,
        wasOptimized: false,
      };
    }

    logWarn(`Payload exceeds ${this.MAX_REQUEST_TOKENS} tokens. Starting optimization...`);

    let optimizedTree = treeStructure;
    let optimizedFiles = [...importantFiles];
    let wasOptimized = true;

    // Strategy 1: Remove least important files
    if (totalTokens > this.MAX_REQUEST_TOKENS) {
      const rankedFiles = this.rankFilesByImportance(optimizedFiles);
      
      while (totalTokens > this.MAX_REQUEST_TOKENS && optimizedFiles.length > 3) {
        // Keep at least 3 most important files
        optimizedFiles.pop();
        filesText = this.generateFilesText(optimizedFiles);
        totalTokens = this.estimateTokens(treeText + filesText + repoInfoText);
        logInfo(`Removed file. New token count: ${totalTokens}`);
      }
    }

    // Strategy 2: Truncate large file contents
    if (totalTokens > this.MAX_REQUEST_TOKENS) {
      optimizedFiles = optimizedFiles.map(file => {
        const maxContentChars = 1000; // ~250 tokens per file
        return {
          ...file,
          content: this.truncateContent(file.content, maxContentChars),
        };
      });
      
      filesText = this.generateFilesText(optimizedFiles);
      totalTokens = this.estimateTokens(treeText + filesText + repoInfoText);
      logInfo(`Truncated file contents. New token count: ${totalTokens}`);
    }

    // Strategy 3: Compress tree structure (reduce depth)
    if (totalTokens > this.MAX_REQUEST_TOKENS) {
      optimizedTree = this.compressTree(optimizedTree, 3); // Max 3 levels deep
      treeText = this.generateTreeText(optimizedTree);
      totalTokens = this.estimateTokens(treeText + filesText + repoInfoText);
      logInfo(`Compressed tree structure. New token count: ${totalTokens}`);
    }

    // Strategy 4: Further truncate files if still too large
    if (totalTokens > this.MAX_REQUEST_TOKENS) {
      optimizedFiles = optimizedFiles.map(file => {
        const maxContentChars = 500; // ~125 tokens per file
        return {
          ...file,
          content: this.truncateContent(file.content, maxContentChars),
        };
      });
      
      filesText = this.generateFilesText(optimizedFiles);
      totalTokens = this.estimateTokens(treeText + filesText + repoInfoText);
      logInfo(`Further truncated files. New token count: ${totalTokens}`);
    }

    // Strategy 5: Keep only top 2 most important files
    if (totalTokens > this.MAX_REQUEST_TOKENS && optimizedFiles.length > 2) {
      optimizedFiles = optimizedFiles.slice(0, 2);
      filesText = this.generateFilesText(optimizedFiles);
      totalTokens = this.estimateTokens(treeText + filesText + repoInfoText);
      logInfo(`Kept only top 2 files. New token count: ${totalTokens}`);
    }

    // Strategy 6: Compress tree to 2 levels
    if (totalTokens > this.MAX_REQUEST_TOKENS) {
      optimizedTree = this.compressTree(optimizedTree, 2);
      treeText = this.generateTreeText(optimizedTree);
      totalTokens = this.estimateTokens(treeText + filesText + repoInfoText);
      logInfo(`Compressed tree to 2 levels. New token count: ${totalTokens}`);
    }

    // Strategy 7: Remove all file contents, keep only names
    if (totalTokens > this.MAX_REQUEST_TOKENS) {
      optimizedFiles = optimizedFiles.map(file => ({
        ...file,
        content: `[Content removed to fit token limit]`,
      }));
      
      filesText = this.generateFilesText(optimizedFiles);
      totalTokens = this.estimateTokens(treeText + filesText + repoInfoText);
      logInfo(`Removed all file contents. New token count: ${totalTokens}`);
    }

    logInfo(`Optimization complete. Final token count: ${totalTokens}`);

    return {
      optimizedTree,
      optimizedFiles,
      totalTokens,
      wasOptimized,
    };
  }

  /**
   * Generates files text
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
   * Generates repository info text
   */
  private generateRepoInfoText(repositoryInfo: any): string {
    return `REPOSITORY INFORMATION:
Name: ${repositoryInfo.name}
URL: ${repositoryInfo.url}
`;
  }
}

export const payloadOptimizerService = new PayloadOptimizerService();

// Made with Bob
