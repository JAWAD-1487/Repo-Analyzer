import path from 'path';
import { ImportantFile, TreeNode } from '../types';
import { readFileSafely, isTextFile } from '../utils/helpers';
import { logInfo, logError } from '../utils/logger';

/**
 * File Analyzer Service
 * Detects and reads important configuration and documentation files
 */
export class FileAnalyzerService {
  private readonly importantFilePatterns = [
    'README.md',
    'readme.md',
    'README',
    'package.json',
    'package-lock.json',
    'yarn.lock',
    'pnpm-lock.yaml',
    'requirements.txt',
    'Pipfile',
    'pyproject.toml',
    'setup.py',
    'Cargo.toml',
    'Cargo.lock',
    'go.mod',
    'go.sum',
    'pom.xml',
    'build.gradle',
    'composer.json',
    'Gemfile',
    'Gemfile.lock',
    'Dockerfile',
    'docker-compose.yml',
    'docker-compose.yaml',
    '.dockerignore',
    'Makefile',
    'CMakeLists.txt',
    'tsconfig.json',
    'jsconfig.json',
    'next.config.js',
    'next.config.ts',
    'vite.config.js',
    'vite.config.ts',
    'webpack.config.js',
    'rollup.config.js',
    '.eslintrc',
    '.eslintrc.js',
    '.eslintrc.json',
    '.prettierrc',
    '.prettierrc.js',
    '.prettierrc.json',
    '.babelrc',
    'babel.config.js',
    '.gitignore',
    '.env.example',
    '.env.sample',
    'LICENSE',
    'LICENSE.md',
    'CONTRIBUTING.md',
    'CHANGELOG.md',
  ];

  private readonly ignoredDirectories = [
    'node_modules',
    '.git',
    '.next',
    'dist',
    'build',
    'coverage',
    'vendor',
    'target',
    'out',
  ];

  /**
   * Analyzes repository and extracts important files
   */
  async analyzeRepository(rootPath: string, tree: TreeNode[]): Promise<ImportantFile[]> {
    logInfo('Starting file analysis');

    const importantFiles: ImportantFile[] = [];
    // const flatTree = this.flattenTree(tree);

    for (const node of tree) {
      if (node.type === 'file' && this.isImportantFile(node.name)) {
        const filePath = path.join(rootPath, node.path);
        const content = await readFileSafely(filePath, 100); // Max 100KB

        if (content !== null) {
          importantFiles.push({
            name: node.name,
            path: node.path,
            content: this.truncateContent(content, 5000), // Max 5000 chars
            type: this.getFileType(node.name),
          });

          logInfo(`Found important file: ${node.name}`);
          logInfo(`Found important file: ${node.path}`);
        }
      }
    }

    logInfo(`Found ${importantFiles.length} important files`);
    return importantFiles;
  }

  /**
   * Checks if a file is considered important
   */
  private isImportantFile(filename: string): boolean {
    return this.importantFilePatterns.some(pattern => {
      if (pattern.includes('*')) {
        const regex = new RegExp(pattern.replace(/\*/g, '.*'));
        return regex.test(filename);
      }
      return filename.toLowerCase() === pattern.toLowerCase();
    });
  }

  /**
   * Determines the type of important file
   */
  private getFileType(filename: string): string {
    const lowerName = filename.toLowerCase();

    if (lowerName.includes('readme')) return 'documentation';
    if (lowerName.includes('package.json')) return 'dependencies';
    if (lowerName.includes('requirements.txt')) return 'dependencies';
    if (lowerName.includes('cargo.toml')) return 'dependencies';
    if (lowerName.includes('go.mod')) return 'dependencies';
    if (lowerName.includes('pom.xml')) return 'dependencies';
    if (lowerName.includes('composer.json')) return 'dependencies';
    if (lowerName.includes('gemfile')) return 'dependencies';
    if (lowerName.includes('pyproject.toml')) return 'dependencies';
    if (lowerName.includes('dockerfile')) return 'container';
    if (lowerName.includes('docker-compose')) return 'container';
    if (lowerName.includes('config')) return 'configuration';
    if (lowerName.includes('tsconfig')) return 'configuration';
    if (lowerName.includes('vite.config')) return 'configuration';
    if (lowerName.includes('next.config')) return 'configuration';
    if (lowerName.includes('webpack.config')) return 'configuration';
    if (lowerName.includes('.eslintrc')) return 'linting';
    if (lowerName.includes('.prettierrc')) return 'formatting';
    if (lowerName.includes('license')) return 'license';
    if (lowerName.includes('contributing')) return 'documentation';
    if (lowerName.includes('changelog')) return 'documentation';
    if (lowerName.includes('.gitignore')) return 'git';
    if (lowerName.includes('.env')) return 'environment';
    if (lowerName.includes('makefile')) return 'build';

    return 'other';
  }

  /**
   * Truncates content to specified length
   */
  private truncateContent(content: string, maxLength: number): string {
    if (content.length <= maxLength) {
      return content;
    }
    return content.substring(0, maxLength) + '\n... (truncated)';
  }

  /**
   * Flattens tree structure to array
   */
  private flattenTree(tree: TreeNode[]): TreeNode[] {
    const flat: TreeNode[] = [];

    const traverse = (nodes: TreeNode[]) => {
      for (const node of nodes) {

        if ( node.type === 'folder' && this.ignoredDirectories.includes(node.name)) {
          continue;
        }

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
   * Extracts key information from package.json
   */
  extractPackageInfo(content: string): any {
    try {
      const pkg = JSON.parse(content);
      return {
        name: pkg.name,
        version: pkg.version,
        description: pkg.description,
        dependencies: Object.keys(pkg.dependencies || {}),
        devDependencies: Object.keys(pkg.devDependencies || {}),
        scripts: Object.keys(pkg.scripts || {}),
      };
    } catch (error) {
      logError('Failed to parse package.json', error);
      return null;
    }
  }

  /**
   * Detects framework from important files
   */
  detectFramework(importantFiles: ImportantFile[]): string[] {
    const frameworks: Set<string> = new Set();

    for (const file of importantFiles) {
      if (file.name === 'package.json') {
        try {
          const pkg = JSON.parse(file.content);
          const deps = { ...pkg.dependencies, ...pkg.devDependencies };

          if (deps['next']) frameworks.add('Next.js');
          if (deps['react']) frameworks.add('React');
          if (deps['vue']) frameworks.add('Vue.js');
          if (deps['@angular/core']) frameworks.add('Angular');
          if (deps['svelte']) frameworks.add('Svelte');
          if (deps['express']) frameworks.add('Express');
          if (deps['fastify']) frameworks.add('Fastify');
          if (deps['nestjs']) frameworks.add('NestJS');
          if (deps['gatsby']) frameworks.add('Gatsby');
          if (deps['nuxt']) frameworks.add('Nuxt.js');
        } catch (error) {
          // Ignore parse errors
        }
      }

      if (file.name === 'requirements.txt') {
        if (file.content.includes('django')) frameworks.add('Django');
        if (file.content.includes('flask')) frameworks.add('Flask');
        if (file.content.includes('fastapi')) frameworks.add('FastAPI');
      }

      if (file.name === 'Cargo.toml') {
        frameworks.add('Rust');
      }

      if (file.name === 'go.mod') {
        frameworks.add('Go');
      }
    }

    return Array.from(frameworks);
  }

  /**
   * Generates a summary of important files for AI context
   */
  generateFilesSummary(importantFiles: ImportantFile[]): string {
    let summary = 'IMPORTANT FILES:\n\n';

    for (const file of importantFiles) {
      summary += `${file.name}:\n`;
      summary += `${file.content}\n\n`;
      summary += '---\n\n';
    }

    return summary;
  }
}

export const fileAnalyzerService = new FileAnalyzerService();

// Made with Bob
