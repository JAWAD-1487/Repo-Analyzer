import path from 'path';
import { promises as fs } from 'fs';
import { TreeNode, ScanOptions, ScanResult, RepositoryStatistics } from '../types';
import { 
  shouldIgnore, 
  getFileExtension, 
  detectLanguage,
  sanitizePath 
} from '../utils/helpers';
import { logInfo, logError } from '../utils/logger';

/**
 * Scanner Service
 * Scans repository directory structure and builds tree representation
 */
export class ScannerService {
  private readonly defaultIgnorePatterns = [
    'node_modules',
    '.git',
    'dist',
    'build',
    'out',
    '.next',
    'coverage',
    '.cache',
    '.vscode',
    '.idea',
    '*.exe',
    '*.bin',
    '*.dll',
    '*.so',
    '*.dylib',
    '.DS_Store',
    'Thumbs.db',
    '__pycache__',
    '*.pyc',
    '.pytest_cache',
    'venv',
    'env',
    '.env',
    'target',
    'vendor',
  ];

  /**
   * Scans a directory and builds a tree structure
   */
  async scanDirectory(rootPath: string, options?: Partial<ScanOptions>): Promise<ScanResult> {
    const ignorePatterns = options?.ignorePatterns || this.defaultIgnorePatterns;
    const maxDepth = options?.maxDepth || 10;

    logInfo(`Starting directory scan: ${rootPath}`);

    const statistics: RepositoryStatistics = {
      totalFiles: 0,
      totalFolders: 0,
      languages: [],
      totalSize: 0,
    };

    const languageCount: Map<string, number> = new Map();

    try {
      const tree = await this.scanRecursive(
        rootPath,
        rootPath,
        ignorePatterns,
        maxDepth,
        0,
        statistics,
        languageCount
      );

      // Extract unique languages sorted by frequency
      statistics.languages = Array.from(languageCount.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([lang]) => lang)
        .filter(lang => lang !== 'Unknown');

      logInfo(`Scan complete: ${statistics.totalFiles} files, ${statistics.totalFolders} folders`);

      return {
        tree,
        statistics,
        importantFiles: [], // Will be populated by FileAnalyzer service
      };
    } catch (error) {
      logError('Error scanning directory', error);
      throw error;
    }
  }

  /**
   * Recursively scans directory structure
   */
  private async scanRecursive(
    rootPath: string,
    currentPath: string,
    ignorePatterns: string[],
    maxDepth: number,
    currentDepth: number,
    statistics: RepositoryStatistics,
    languageCount: Map<string, number>
  ): Promise<TreeNode[]> {
    if (currentDepth >= maxDepth) {
      return [];
    }

    const nodes: TreeNode[] = [];

    try {
      const entries = await fs.readdir(currentPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        const relativePath = path.relative(rootPath, fullPath);

        // Skip ignored patterns
        if (shouldIgnore(relativePath, ignorePatterns)) {
          continue;
        }

        if (entry.isDirectory()) {
          statistics.totalFolders++;

          const children = await this.scanRecursive(
            rootPath,
            fullPath,
            ignorePatterns,
            maxDepth,
            currentDepth + 1,
            statistics,
            languageCount
          );

          nodes.push({
            type: 'folder',
            name: entry.name,
            path: sanitizePath(relativePath),
            explanation: '', // Will be filled by AI
            children,
          });
        } else if (entry.isFile()) {
          statistics.totalFiles++;

          const stats = await fs.stat(fullPath);
          statistics.totalSize += stats.size;

          const extension = getFileExtension(entry.name);
          const language = detectLanguage(extension);

          // Track language usage
          if (language !== 'Unknown') {
            languageCount.set(language, (languageCount.get(language) || 0) + 1);
          }

          nodes.push({
            type: 'file',
            name: entry.name,
            path: sanitizePath(relativePath),
            explanation: '', // Will be filled by AI
            size: stats.size,
            extension,
          });
        }
      }

      // Sort: folders first, then files, both alphabetically
      nodes.sort((a, b) => {
        if (a.type !== b.type) {
          return a.type === 'folder' ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });

      return nodes;
    } catch (error) {
      logError(`Error scanning directory: ${currentPath}`, error);
      return [];
    }
  }

  /**
   * Converts tree structure to a flat list for easier processing
   */
  flattenTree(tree: TreeNode[]): TreeNode[] {
    const flat: TreeNode[] = [];

    const traverse = (nodes: TreeNode[]) => {
      for (const node of nodes) {
        flat.push(node);
        if (node.children) {
          traverse(node.children);
        }
      }
    };

    traverse(tree);
    return flat;
  }

  /**
   * Generates a text representation of the tree structure
   */
  generateTreeText(tree: TreeNode[], indent: string = ''): string {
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
   * Finds a node in the tree by path
   */
  findNodeByPath(tree: TreeNode[], targetPath: string): TreeNode | null {
    for (const node of tree) {
      if (node.path === targetPath) {
        return node;
      }

      if (node.children) {
        const found = this.findNodeByPath(node.children, targetPath);
        if (found) {
          return found;
        }
      }
    }

    return null;
  }

  /**
   * Gets the primary language of the repository
   */
  getPrimaryLanguage(statistics: RepositoryStatistics): string {
    if (statistics.languages.length === 0) {
      return 'Unknown';
    }
    return statistics.languages[0];
  }
}

export const scannerService = new ScannerService();

// Made with Bob
