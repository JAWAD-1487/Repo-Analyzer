import path from 'path';
import { promises as fs } from 'fs';

/**
 * Validates if a string is a valid GitHub repository URL
 */
export const isValidGitHubUrl = (url: string): boolean => {
  const githubUrlPattern = /^https?:\/\/(www\.)?github\.com\/[\w-]+\/[\w.-]+\/?$/;
  return githubUrlPattern.test(url);
};

/**
 * Extracts repository name from GitHub URL
 */
export const extractRepoName = (url: string): string => {
  const match = url.match(/github\.com\/([\w-]+)\/([\w.-]+)/);
  if (!match) {
    throw new Error('Invalid GitHub URL format');
  }
  return match[2].replace(/\.git$/, '');
};

/**
 * Extracts owner and repository name from GitHub URL
 */
export const extractRepoInfo = (url: string): { owner: string; repo: string } => {
  const match = url.match(/github\.com\/([\w-]+)\/([\w.-]+)/);
  if (!match) {
    throw new Error('Invalid GitHub URL format');
  }
  return {
    owner: match[1],
    repo: match[2].replace(/\.git$/, ''),
  };
};

/**
 * Formats bytes to human-readable size
 */
export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

/**
 * Gets file extension from filename
 */
export const getFileExtension = (filename: string): string => {
  const ext = path.extname(filename);
  return ext ? ext.slice(1).toLowerCase() : '';
};

/**
 * Detects programming language from file extension
 */
export const detectLanguage = (extension: string): string => {
  const languageMap: Record<string, string> = {
    js: 'JavaScript',
    jsx: 'JavaScript',
    ts: 'TypeScript',
    tsx: 'TypeScript',
    py: 'Python',
    java: 'Java',
    cpp: 'C++',
    c: 'C',
    cs: 'C#',
    go: 'Go',
    rs: 'Rust',
    rb: 'Ruby',
    php: 'PHP',
    swift: 'Swift',
    kt: 'Kotlin',
    scala: 'Scala',
    html: 'HTML',
    css: 'CSS',
    scss: 'SCSS',
    sass: 'SASS',
    json: 'JSON',
    xml: 'XML',
    yaml: 'YAML',
    yml: 'YAML',
    md: 'Markdown',
    sh: 'Shell',
    bash: 'Bash',
    sql: 'SQL',
    r: 'R',
    dart: 'Dart',
    vue: 'Vue',
    svelte: 'Svelte',
  };
  
  return languageMap[extension] || 'Unknown';
};

/**
 * Checks if a file should be ignored based on patterns
 */
export const shouldIgnore = (filePath: string, ignorePatterns: string[]): boolean => {
  const normalizedPath = filePath.replace(/\\/g, '/');
  
  return ignorePatterns.some(pattern => {
    if (pattern.includes('*')) {
      const regex = new RegExp(pattern.replace(/\*/g, '.*'));
      return regex.test(normalizedPath);
    }
    return normalizedPath.includes(pattern);
  });
};

/**
 * Gets directory size recursively
 */
export const getDirectorySize = async (dirPath: string): Promise<number> => {
  let totalSize = 0;
  
  try {
    const files = await fs.readdir(dirPath, { withFileTypes: true });
    
    for (const file of files) {
      const filePath = path.join(dirPath, file.name);
      
      if (file.isDirectory()) {
        totalSize += await getDirectorySize(filePath);
      } else {
        const stats = await fs.stat(filePath);
        totalSize += stats.size;
      }
    }
  } catch (error) {
    console.error(`Error calculating directory size: ${error}`);
  }
  
  return totalSize;
};

/**
 * Checks if directory exists
 */
export const directoryExists = async (dirPath: string): Promise<boolean> => {
  try {
    const stats = await fs.stat(dirPath);
    return stats.isDirectory();
  } catch {
    return false;
  }
};

/**
 * Creates directory if it doesn't exist
 */
export const ensureDirectory = async (dirPath: string): Promise<void> => {
  try {
    await fs.mkdir(dirPath, { recursive: true });
  } catch (error) {
    throw new Error(`Failed to create directory: ${error}`);
  }
};

/**
 * Sanitizes file path to prevent path traversal attacks
 */
export const sanitizePath = (filePath: string): string => {
  return path.normalize(filePath).replace(/^(\.\.(\/|\\|$))+/, '');
};

/**
 * Generates a unique temporary directory name
 */
export const generateTempDirName = (): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `repo_${timestamp}_${random}`;
};

/**
 * Delays execution for specified milliseconds
 */
export const delay = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};


/**
 * Truncates text to specified length
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
};

/**
 * Checks if file is a text file based on extension
 */
export const isTextFile = (filename: string): boolean => {
  const textExtensions = [
    'txt', 'md', 'json', 'xml', 'yaml', 'yml', 'toml', 'ini', 'conf',
    'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'cpp', 'c', 'h', 'cs',
    'go', 'rs', 'rb', 'php', 'swift', 'kt', 'scala', 'html', 'css',
    'scss', 'sass', 'less', 'vue', 'svelte', 'sh', 'bash', 'sql',
    'r', 'dart', 'dockerfile', 'gitignore', 'env', 'lock'
  ];
  
  const ext = getFileExtension(filename);
  return textExtensions.includes(ext) || filename.startsWith('.');
};

/**
 * Reads file content safely with size limit
 */
export const readFileSafely = async (
  filePath: string,
  maxSizeKB: number = 100
): Promise<string | null> => {
  try {
    const stats = await fs.stat(filePath);
    const sizeKB = stats.size / 1024;
    
    if (sizeKB > maxSizeKB) {
      return null;
    }
    
    const content = await fs.readFile(filePath, 'utf-8');
    return content;
  } catch (error) {
    console.error(`Error reading file ${filePath}: ${error}`);
    return null;
  }
};

// Made with Bob
