import path from 'path';
import { promises as fs } from 'fs';
import { TreeNode, AIAnalysisResponse, RepositoryStatistics } from '../types';
import { logInfo, logWarn } from '../utils/logger';

/**
 * Fallback Service
 * Generates project tree with line counts when AI fails
 */
export class FallbackService {
  private readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB max file size
  private readonly BINARY_EXTENSIONS = [
    '.exe', '.dll', '.so', '.dylib', '.bin', '.obj', '.o',
    '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.ico', '.svg',
    '.mp3', '.mp4', '.avi', '.mov', '.wmv', '.flv',
    '.zip', '.tar', '.gz', '.rar', '.7z',
    '.pdf', '.doc', '.docx', '.xls', '.xlsx',
    '.ttf', '.woff', '.woff2', '.eot',
  ];

  /**
   * Generates fallback response with project tree and line counts
   */
  async generateFallbackResponse(
    repoPath: string,
    treeStructure: TreeNode[],
    statistics: RepositoryStatistics,
    repositoryName: string
  ): Promise<AIAnalysisResponse> {
    logWarn('Generating fallback response due to AI failure');

    try {
      // Add line counts to tree structure
      const enrichedTree = await this.addLineCountsToTree(repoPath, treeStructure);

      // Calculate total lines of code
      const totalLines = this.calculateTotalLines(enrichedTree);

      // Generate project summary
      const projectSummary = this.generateProjectSummary(
        repositoryName,
        statistics,
        totalLines
      );

      // Generate tree text representation
      const treeText = this.generateTreeTextWithLines(enrichedTree);

      logInfo('Fallback response generated successfully');

      return {
        projectSummary,
        treeStructure: enrichedTree,
        rawResponse: `FALLBACK MODE - AI Analysis Unavailable\n\n${projectSummary}\n\n${treeText}`,
      };
    } catch (error) {
      logWarn('Error generating fallback response, using minimal fallback', error);
      return this.generateMinimalFallback(repositoryName, treeStructure, statistics);
    }
  }

  /**
   * Adds line counts to tree structure
   */
  private async addLineCountsToTree(
    repoPath: string,
    tree: TreeNode[]
  ): Promise<TreeNode[]> {
    const enrichedTree: TreeNode[] = [];

    for (const node of tree) {
      const enrichedNode = { ...node };

      if (node.type === 'file') {
        const filePath = path.join(repoPath, node.path);
        const lineCount = await this.countFileLines(filePath, node.extension || '');
        
        enrichedNode.explanation = lineCount > 0 
          ? `${lineCount.toLocaleString()} lines`
          : 'Binary or empty file';
      } else if (node.type === 'folder') {
        // Recursively process children
        if (node.children && node.children.length > 0) {
          enrichedNode.children = await this.addLineCountsToTree(repoPath, node.children);
        }

        // Count total files and folders in this directory
        const stats = this.countFolderContents(enrichedNode.children || []);
        enrichedNode.explanation = `${stats.files} files, ${stats.folders} folders`;
      }

      enrichedTree.push(enrichedNode);
    }

    return enrichedTree;
  }

  /**
   * Counts lines in a file
   */
  private async countFileLines(filePath: string, extension: string): Promise<number> {
    try {
      // Check if file is binary
      if (this.isBinaryFile(extension)) {
        return 0;
      }

      // Check file size
      const stats = await fs.stat(filePath);
      if (stats.size > this.MAX_FILE_SIZE) {
        logWarn(`File too large to count lines: ${filePath}`);
        return 0;
      }

      // Read and count lines
      const content = await fs.readFile(filePath, 'utf-8');
      const lines = content.split('\n').length;
      return lines;
    } catch (error) {
      // If file can't be read (binary, permission issues, etc.), return 0
      return 0;
    }
  }

  /**
   * Checks if file is binary based on extension
   */
  private isBinaryFile(extension: string): boolean {
    return this.BINARY_EXTENSIONS.includes(extension.toLowerCase());
  }

  /**
   * Counts files and folders in a directory tree
   */
  private countFolderContents(children: TreeNode[]): { files: number; folders: number } {
    let files = 0;
    let folders = 0;

    for (const child of children) {
      if (child.type === 'file') {
        files++;
      } else if (child.type === 'folder') {
        folders++;
        const subStats = this.countFolderContents(child.children || []);
        files += subStats.files;
        folders += subStats.folders;
      }
    }

    return { files, folders };
  }

  /**
   * Calculates total lines of code in the tree
   */
  private calculateTotalLines(tree: TreeNode[]): number {
    let totalLines = 0;

    const traverse = (nodes: TreeNode[]) => {
      for (const node of nodes) {
        if (node.type === 'file' && node.explanation) {
          const match = node.explanation.match(/^([\d,]+)\s+lines$/);
          if (match) {
            totalLines += parseInt(match[1].replace(/,/g, ''), 10);
          }
        }
        if (node.children) {
          traverse(node.children);
        }
      }
    };

    traverse(tree);
    return totalLines;
  }

  /**
   * Generates project summary
   */
  private generateProjectSummary(
    repositoryName: string,
    statistics: RepositoryStatistics,
    totalLines: number
  ): string {
    const languages = statistics.languages.length > 0
      ? statistics.languages.slice(0, 3).join(', ')
      : 'Multiple languages';

    return `${repositoryName} is a software project containing ${statistics.totalFiles} files across ${statistics.totalFolders} directories. The codebase consists of approximately ${totalLines.toLocaleString()} lines of code, primarily using ${languages}. This analysis was generated automatically due to AI service unavailability.`;
  }

  /**
   * Generates tree text representation with line counts
   */
  private generateTreeTextWithLines(tree: TreeNode[], indent: string = ''): string {
    let text = '';

    for (let i = 0; i < tree.length; i++) {
      const node = tree[i];
      const isLast = i === tree.length - 1;
      const prefix = isLast ? '└── ' : '├── ';
      const childIndent = indent + (isLast ? '    ' : '│   ');

      const explanation = node.explanation ? ` (${node.explanation})` : '';
      text += `${indent}${prefix}${node.name}${explanation}\n`;

      if (node.children && node.children.length > 0) {
        text += this.generateTreeTextWithLines(node.children, childIndent);
      }
    }

    return text;
  }

  /**
   * Generates minimal fallback when full fallback fails
   */
  private generateMinimalFallback(
    repositoryName: string,
    treeStructure: TreeNode[],
    statistics: RepositoryStatistics
  ): AIAnalysisResponse {
    const projectSummary = `${repositoryName} contains ${statistics.totalFiles} files and ${statistics.totalFolders} directories. AI analysis is currently unavailable.`;

    // Add basic explanations to tree
    const basicTree = this.addBasicExplanations(treeStructure);

    return {
      projectSummary,
      treeStructure: basicTree,
      rawResponse: 'FALLBACK MODE - Minimal analysis provided',
    };
  }

  /**
   * Adds basic explanations to tree structure
   */
  private addBasicExplanations(tree: TreeNode[]): TreeNode[] {
    return tree.map(node => {
      const enrichedNode = { ...node };

      if (node.type === 'file') {
        enrichedNode.explanation = this.getBasicFileExplanation(node.name, node.extension);
      } else if (node.type === 'folder') {
        enrichedNode.explanation = this.getBasicFolderExplanation(node.name);
        if (node.children) {
          enrichedNode.children = this.addBasicExplanations(node.children);
        }
      }

      return enrichedNode;
    });
  }

  /**
   * Gets basic file explanation based on name/extension
   */
  private getBasicFileExplanation(name: string, extension?: string): string {
    const lowerName = name.toLowerCase();

    // Documentation files
    if (lowerName.includes('readme')) return 'Project documentation';
    if (lowerName.includes('license')) return 'License information';
    if (lowerName.includes('changelog')) return 'Version history';
    if (lowerName.includes('contributing')) return 'Contribution guidelines';

    // Configuration files
    if (lowerName === 'package.json') return 'Node.js dependencies';
    if (lowerName === 'tsconfig.json') return 'TypeScript configuration';
    if (lowerName === 'dockerfile') return 'Docker container definition';
    if (lowerName.includes('config')) return 'Configuration file';
    if (lowerName === '.gitignore') return 'Git ignore rules';
    if (lowerName === '.env.example') return 'Environment variables template';

    // By extension
    if (extension) {
      const ext = extension.toLowerCase();
      if (['.ts', '.tsx'].includes(ext)) return 'TypeScript source file';
      if (['.js', '.jsx'].includes(ext)) return 'JavaScript source file';
      if (['.py'].includes(ext)) return 'Python source file';
      if (['.java'].includes(ext)) return 'Java source file';
      if (['.go'].includes(ext)) return 'Go source file';
      if (['.rs'].includes(ext)) return 'Rust source file';
      if (['.css', '.scss', '.sass'].includes(ext)) return 'Stylesheet';
      if (['.html'].includes(ext)) return 'HTML template';
      if (['.json'].includes(ext)) return 'JSON data file';
      if (['.md'].includes(ext)) return 'Markdown documentation';
      if (['.yml', '.yaml'].includes(ext)) return 'YAML configuration';
    }

    return 'Source file';
  }

  /**
   * Gets basic folder explanation based on name
   */
  private getBasicFolderExplanation(name: string): string {
    const lowerName = name.toLowerCase();

    if (lowerName === 'src') return 'Source code directory';
    if (lowerName === 'test' || lowerName === 'tests') return 'Test files';
    if (lowerName === 'docs') return 'Documentation';
    if (lowerName === 'public') return 'Public assets';
    if (lowerName === 'components') return 'UI components';
    if (lowerName === 'pages') return 'Page components';
    if (lowerName === 'api') return 'API endpoints';
    if (lowerName === 'utils' || lowerName === 'helpers') return 'Utility functions';
    if (lowerName === 'config') return 'Configuration files';
    if (lowerName === 'lib' || lowerName === 'libraries') return 'Library code';
    if (lowerName === 'models') return 'Data models';
    if (lowerName === 'controllers') return 'Controller logic';
    if (lowerName === 'services') return 'Service layer';
    if (lowerName === 'middleware') return 'Middleware functions';
    if (lowerName === 'routes') return 'Route definitions';
    if (lowerName === 'types') return 'Type definitions';
    if (lowerName === 'styles') return 'Stylesheets';
    if (lowerName === 'assets') return 'Static assets';

    return 'Project directory';
  }
}

export const fallbackService = new FallbackService();

// Made with Bob