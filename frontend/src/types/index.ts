export interface TreeNode {
  type: 'file' | 'folder';
  name: string;
  path: string;
  explanation: string;
  children?: TreeNode[];
  size?: number;
  extension?: string;
}

export interface RepositoryInfo {
  name: string;
  url: string;
  language: string;
  size: string;
}

export interface RepositoryStatistics {
  totalFiles: number;
  totalFolders: number;
  languages: string[];
  totalSize: number;
}

export interface AnalysisData {
  projectSummary: string;
  repository: RepositoryInfo;
  treeStructure: TreeNode[];
  statistics: RepositoryStatistics;
  rawAIResponse: string;
  aiGenerated: boolean;
  warning?: string;
}

export interface ApiResponse {
  success: boolean;
  data: AnalysisData;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  statusCode: number;
  details?: any;
  retryAfter?: number;
}

export interface AnalyzeRequest {
  repoUrl: string;
}

// Made with Bob
