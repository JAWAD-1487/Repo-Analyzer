import axios, { AxiosError } from 'axios';
import { ApiResponse, AnalysisData, ApiError, AnalyzeRequest } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

class ApiService {
  private baseURL: string;

  constructor() {
    this.baseURL = API_URL;
  }

  async analyzeRepository(repoUrl: string): Promise<AnalysisData> {
    try {
      const response = await axios.post<ApiResponse>(
        `${this.baseURL}/api/analyze`,
        { repoUrl } as AnalyzeRequest,
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 120000,
        }
      );

      if (!response.data.success || !response.data.data) {
        throw {
          code: 'API_ERROR',
          message: response.data.error?.message || 'Analysis failed',
          statusCode: 500,
          details: response.data.error?.details,
        } as ApiError;
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<ApiResponse>;
        
        if (axiosError.response) {
          const statusCode = axiosError.response.status;
          const errorData = axiosError.response.data?.error;
          
          let message = errorData?.message || 'An error occurred while analyzing the repository';
          
          if (statusCode === 413 || message.includes('20MB') || message.includes('too large')) {
            message = 'Repository size exceeds 20MB limit. This demo application is limited to repositories under 20MB for performance reasons.';
          }

          if (statusCode === 429) {
            message = 'You have sent multiple requests, try again in an hour';
          }
          
          throw {
            code: errorData?.code || 'UNKNOWN_ERROR',
            message,
            statusCode,
            details: errorData?.details,
          } as ApiError;
        } else if (axiosError.request) {
          throw {
            code: 'CONNECTION_ERROR',
            message: 'Unable to connect to the server. Please ensure the backend is running.',
            statusCode: 0,
          } as ApiError;
        }
      }
      
      if ((error as ApiError).code) {
        throw error;
      }
      
      throw {
        code: 'UNEXPECTED_ERROR',
        message: 'An unexpected error occurred',
        statusCode: 500,
      } as ApiError;
    }
  }

  isValidGitHubUrl(url: string): boolean {
    const githubUrlPattern = /^https?:\/\/(www\.)?github\.com\/[\w-]+\/[\w.-]+\/?$/;
    return githubUrlPattern.test(url);
  }
}

export const apiService = new ApiService();

// Made with Bob
