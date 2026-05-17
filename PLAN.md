# GitHub Repository Analyzer - Technical Plan

## Project Overview
Full-stack AI-powered application that analyzes GitHub repositories and provides intelligent explanations of project structure using Groq AI (llama-3.3-70b-versatile model).

## Architecture Overview

```mermaid
graph TB
    User[User Browser]
    Frontend[Next.js Frontend<br/>Port 3000]
    Backend[Express Backend<br/>Port 5000]
    Groq[Groq AI API<br/>llama-3.3-70b-versatile]
    Git[Git Clone]
    TempDir[Temporary Directory]
    
    User -->|Paste GitHub URL| Frontend
    Frontend -->|POST /analyze| Backend
    Backend -->|Clone Repository| Git
    Git -->|Store Files| TempDir
    Backend -->|Scan Structure| TempDir
    Backend -->|Send Context| Groq
    Groq -->|AI Analysis| Backend
    Backend -->|JSON Response| Frontend
    Frontend -->|Display Tree| User
    Backend -->|Cleanup| TempDir
```

## Project Structure

```
github-repo-analyzer/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── env.config.ts          # Environment configuration
│   │   ├── controllers/
│   │   │   └── analyze.controller.ts  # Request handlers
│   │   ├── services/
│   │   │   ├── git.service.ts         # Repository cloning
│   │   │   ├── scanner.service.ts     # Directory scanning
│   │   │   ├── fileAnalyzer.service.ts # Important file detection
│   │   │   ├── ai.service.ts          # Groq AI API integration
│   │   │   └── cleanup.service.ts     # Temp directory cleanup
│   │   ├── middleware/
│   │   │   ├── errorHandler.ts        # Global error handling
│   │   │   ├── rateLimiter.ts         # Rate limiting
│   │   │   └── validator.ts           # Input validation
│   │   ├── routes/
│   │   │   └── analyze.routes.ts      # API routes
│   │   ├── types/
│   │   │   └── index.ts               # TypeScript types
│   │   ├── utils/
│   │   │   └── helpers.ts             # Utility functions
│   │   └── server.ts                  # Express server setup
│   ├── temp/                          # Temporary clone directory
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx             # Root layout
│   │   │   ├── page.tsx               # Main page
│   │   │   └── globals.css            # Global styles
│   │   ├── components/
│   │   │   ├── Header.tsx             # App header/logo
│   │   │   ├── SearchBar.tsx          # URL input
│   │   │   ├── LoadingAnimation.tsx   # Loading state
│   │   │   ├── TreeView.tsx           # Tree structure display
│   │   │   ├── FileNode.tsx           # File representation
│   │   │   ├── FolderNode.tsx         # Folder representation
│   │   │   └── ResultDisplay.tsx      # Analysis results
│   │   ├── services/
│   │   │   └── api.service.ts         # Backend API calls
│   │   ├── types/
│   │   │   └── index.ts               # TypeScript types
│   │   └── utils/
│   │       └── helpers.ts             # Utility functions
│   ├── public/
│   ├── .env.local.example
│   ├── next.config.js
│   ├── package.json
│   └── tsconfig.json
│
└── README.md
```

## Backend Architecture

### Data Flow
```mermaid
sequenceDiagram
    participant Client
    participant API
    participant GitService
    participant Scanner
    participant FileAnalyzer
    participant AIService
    participant Cleanup
    
    Client->>API: POST /analyze {repoUrl}
    API->>GitService: Clone repository
    GitService->>Scanner: Scan directory structure
    Scanner->>FileAnalyzer: Detect important files
    FileAnalyzer->>AIService: Send context to Groq AI
    AIService->>API: Return AI analysis
    API->>Cleanup: Delete temp directory
    API->>Client: Return analysis result
```

### Key Backend Components

#### 1. Git Service
- Clone repositories using `simple-git`
- Validate GitHub URLs
- Handle authentication for private repos (optional)
- Timeout protection (5 minutes max)
- Size limit enforcement (500MB max)

#### 2. Scanner Service
- Recursive directory traversal
- Build tree structure with parent-child relationships
- Ignore patterns: `node_modules`, `.git`, `dist`, `build`, `*.exe`, `*.bin`
- Track file counts and sizes
- Detect programming languages

#### 3. File Analyzer Service
- Detect important files by pattern matching
- Read small files (<100KB)
- Extract key information from config files
- Identify frameworks and dependencies

**Important Files to Detect:**
- README.md
- package.json
- requirements.txt
- pyproject.toml
- Cargo.toml
- pom.xml
- composer.json
- go.mod
- Dockerfile
- vite.config.js
- next.config.js
- tsconfig.json
- .env.example

#### 4. AI Service (Groq AI)
- Format repository context for Groq AI (llama-3.3-70b-versatile model)
- Send structured prompt with tree and file contents
- Parse AI response
- Handle API errors with detailed error messages
- Implement retry logic with exponential backoff
- Handle rate limit errors (429) gracefully
- Handle quota exceeded errors
- Provide user-friendly error messages for all failure scenarios

#### 5. Cleanup Service
- Delete temporary directories after analysis
- Scheduled cleanup for orphaned directories
- Error recovery

### API Specification

**POST /analyze**

Request:
```json
{
  "repoUrl": "https://github.com/username/repository"
}
```

Success Response (200):
```json
{
  "success": true,
  "data": {
    "projectSummary": "Brief project description",
    "repository": {
      "name": "repository-name",
      "url": "https://github.com/username/repository",
      "language": "JavaScript",
      "size": "2.5 MB"
    },
    "treeStructure": [
      {
        "type": "folder",
        "name": "src",
        "path": "src",
        "explanation": "Main source code directory",
        "children": [
          {
            "type": "file",
            "name": "index.js",
            "path": "src/index.js",
            "explanation": "Application entry point"
          }
        ]
      }
    ],
    "statistics": {
      "totalFiles": 45,
      "totalFolders": 12,
      "languages": ["JavaScript", "TypeScript"]
    },
    "rawAIResponse": "Full AI analysis text"
  }
}
```

Error Response (400/500):
```json
{
  "success": false,
  "error": {
    "message": "Invalid repository URL",
    "code": "INVALID_URL"
  }
}
```

## Frontend Architecture

### Component Hierarchy
```mermaid
graph TD
    Page[page.tsx]
    Header[Header Component]
    SearchBar[SearchBar Component]
    Loading[LoadingAnimation]
    Result[ResultDisplay]
    TreeView[TreeView Component]
    FolderNode[FolderNode]
    FileNode[FileNode]
    
    Page --> Header
    Page --> SearchBar
    Page --> Loading
    Page --> Result
    Result --> TreeView
    TreeView --> FolderNode
    TreeView --> FileNode
    FolderNode --> FolderNode
    FolderNode --> FileNode
```

### Key Frontend Features

#### 1. Search Bar Component
- GitHub URL validation
- Real-time input feedback
- Submit on Enter key
- Clear button
- Example placeholder

#### 2. Tree View Component
- Recursive rendering
- Expand/collapse folders
- Indentation visualization
- Icon indicators for file types
- Syntax highlighting for explanations

#### 3. Loading Animation
- Animated spinner
- Progress messages
- Estimated time display

#### 4. Result Display
- Project summary card
- Statistics panel
- Expandable tree structure
- Copy to clipboard
- Download as JSON
- Share URL (bonus)

## Technology Stack

### Backend Dependencies
```json
{
  "express": "^4.18.2",
  "groq-sdk": "^0.3.0",
  "simple-git": "^3.22.0",
  "cors": "^2.8.5",
  "helmet": "^7.1.0",
  "express-rate-limit": "^7.1.5",
  "dotenv": "^16.4.1",
  "zod": "^3.22.4",
  "winston": "^3.11.0",
  "typescript": "^5.3.3",
  "ts-node": "^10.9.2",
  "@types/express": "^4.17.21",
  "@types/cors": "^2.8.17"
}
```

### Frontend Dependencies
```json
{
  "next": "^14.1.0",
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "axios": "^1.6.5",
  "lucide-react": "^0.323.0",
  "tailwindcss": "^3.4.1",
  "framer-motion": "^11.0.3",
  "typescript": "^5.3.3",
  "@types/react": "^18.2.48",
  "@types/node": "^20.11.5"
}
```

## Security Measures

1. **Rate Limiting**: 10 requests per IP per hour
2. **Input Validation**: Strict URL validation with Zod
3. **Size Limits**: Max 500MB repository size
4. **Timeout Protection**: 5-minute analysis timeout
5. **Path Traversal Prevention**: Sanitize all file paths
6. **CORS Configuration**: Whitelist frontend domain
7. **Helmet.js**: Security headers
8. **Environment Variables**: Sensitive data protection
9. **Malicious Repo Protection**: Validate repository before cloning

## Deployment Strategy

### Backend (VPS)
- **OS**: Ubuntu 22.04 LTS
- **Runtime**: Node.js 20.x
- **Process Manager**: PM2
- **Reverse Proxy**: Nginx
- **SSL**: Let's Encrypt (Certbot)
- **Requirements**: Git installed for cloning

**Deployment Steps:**
1. Install Node.js, PM2, Nginx, Git
2. Clone backend repository
3. Install dependencies: `npm install`
4. Build TypeScript: `npm run build`
5. Configure environment variables
6. Start with PM2: `pm2 start dist/server.js`
7. Configure Nginx reverse proxy
8. Setup SSL with Certbot

### Frontend (Vercel)
- Automatic deployments from Git
- Environment variables in Vercel dashboard
- Edge network CDN
- Automatic HTTPS
- Zero configuration needed

**Deployment Steps:**
1. Connect GitHub repository to Vercel
2. Configure environment variables
3. Deploy automatically on push

## Environment Variables

### Backend (.env)
```env
PORT=5000
NODE_ENV=production
GROQ_API_KEY=gsk_xxx
GROQ_MODEL=llama-3.3-70b-versatile
FRONTEND_URL=https://your-frontend.vercel.app
MAX_REPO_SIZE_MB=500
CLONE_TIMEOUT_MS=300000
TEMP_DIR=./temp
RATE_LIMIT_WINDOW_MS=3600000
RATE_LIMIT_MAX_REQUESTS=10
LOG_LEVEL=info
AI_MAX_RETRIES=3
AI_RETRY_DELAY_MS=1000
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

## AI Prompt Strategy

The prompt sent to Groq AI (llama-3.3-70b-versatile) will include:

1. **Repository tree structure** in hierarchical format
2. **Contents of important configuration files**
3. **Detected languages and frameworks**
4. **Clear instructions** to generate one-line explanations
5. **Request for project summary**
6. **Format specifications** for response

### Example Prompt Structure:
```
You are an expert software architect analyzing a GitHub repository. Provide a comprehensive analysis.

REPOSITORY STRUCTURE:
src/
├── components/
│   ├── Header.tsx
│   └── Footer.tsx
├── pages/
│   └── index.tsx
└── utils/
    └── helpers.ts

IMPORTANT FILES:

package.json:
{
  "name": "example-app",
  "dependencies": {
    "react": "^18.2.0",
    "next": "^14.0.0"
  }
}

README.md:
# Example App
A Next.js application...

INSTRUCTIONS:
1. Write exactly ONE concise explanation (max 10 words) for each folder and file
2. Identify the project's main purpose and architecture
3. Detect frameworks, libraries, and technologies used
4. Keep explanations developer-friendly and technical
5. Format your response as JSON with this structure:

{
  "projectSummary": "Brief 2-3 sentence project description",
  "treeStructure": [
    {
      "type": "folder",
      "name": "src",
      "path": "src",
      "explanation": "Main source code directory",
      "children": [...]
    }
  ]
}
```

## Bonus Features Implementation

### 1. Syntax Highlighting
- Use `highlight.js` or `prism.js`
- Apply to code snippets in explanations
- Support multiple languages

### 2. Repository Statistics
- Total files/folders count
- Language distribution
- File size analysis
- Dependency count

### 3. Language Detection
- Analyze file extensions
- Parse configuration files
- Identify primary language

### 4. Download Analysis as JSON
- Export button
- Format JSON with indentation
- Include timestamp

### 5. Shareable Result URL
- Generate unique URL for each analysis
- Store results temporarily (24 hours)
- Copy link to clipboard

### 6. AI-Generated Architecture Summary
- Request architectural overview from Claude
- Identify design patterns
- Suggest improvements

## Testing Strategy

### Backend Tests
- Unit tests for each service
- Integration tests for API endpoints
- Mock Groq AI API responses
- Test error handling

### Frontend Tests
- Component unit tests
- Integration tests for API calls
- E2E tests with Playwright
- Responsive design tests

### Test Repositories
- Small JavaScript project
- Large Python project
- Monorepo structure
- Multi-language project

## Performance Optimization

### Backend
- Stream large file reads
- Parallel file processing
- Cache AI responses (optional)
- Optimize git clone depth

### Frontend
- Code splitting
- Lazy load tree nodes
- Virtual scrolling for large trees
- Optimize re-renders

## Error Handling

### Backend Error Handling

**Comprehensive Error Types:**
1. **Invalid URL Format**
   - Error Code: `INVALID_URL`
   - Message: "Please provide a valid GitHub repository URL"
   - HTTP Status: 400

2. **Repository Not Found**
   - Error Code: `REPO_NOT_FOUND`
   - Message: "Repository not found or is private"
   - HTTP Status: 404

3. **Clone Timeout**
   - Error Code: `CLONE_TIMEOUT`
   - Message: "Repository cloning timed out. Please try a smaller repository"
   - HTTP Status: 408

4. **Size Limit Exceeded**
   - Error Code: `SIZE_LIMIT_EXCEEDED`
   - Message: "Repository size exceeds 500MB limit"
   - HTTP Status: 413

5. **AI API Errors**
   - **Rate Limit (429)**
     - Error Code: `AI_RATE_LIMIT`
     - Message: "AI service rate limit reached. Please try again in a few minutes"
     - HTTP Status: 429
   
   - **Quota Exceeded**
     - Error Code: `AI_QUOTA_EXCEEDED`
     - Message: "AI service quota exceeded. Please contact support"
     - HTTP Status: 429
   
   - **API Key Invalid**
     - Error Code: `AI_AUTH_ERROR`
     - Message: "AI service authentication failed. Please contact support"
     - HTTP Status: 500
   
   - **Model Error**
     - Error Code: `AI_MODEL_ERROR`
     - Message: "AI model encountered an error. Please try again"
     - HTTP Status: 500
   
   - **Timeout**
     - Error Code: `AI_TIMEOUT`
     - Message: "AI analysis timed out. Please try again"
     - HTTP Status: 504

6. **Disk Space Issues**
   - Error Code: `DISK_SPACE_ERROR`
   - Message: "Server storage full. Please try again later"
   - HTTP Status: 507

7. **Git Errors**
   - Error Code: `GIT_ERROR`
   - Message: "Failed to clone repository. Please check the URL"
   - HTTP Status: 500

### Frontend Error Handling

**Error Display Strategy:**
- **Modal/Dialog Box** for all errors
- **Clear error title** and description
- **Suggested actions** for user
- **Error code** for debugging
- **Retry button** when applicable
- **Contact support** link for persistent errors

**Error Categories:**
1. **Network Errors**
   - Display: "Connection failed. Please check your internet connection"
   - Action: Retry button

2. **Invalid Input**
   - Display: "Please enter a valid GitHub repository URL"
   - Action: Clear input and try again

3. **API Timeout**
   - Display: "Request timed out. The repository might be too large"
   - Action: Retry with smaller repository

4. **Rate Limit**
   - Display: "Too many requests. Please wait a few minutes and try again"
   - Action: Show countdown timer

5. **Server Errors**
   - Display: "Server error occurred. Our team has been notified"
   - Action: Contact support link

**Error Modal Component Features:**
- Red/orange color scheme for errors
- Icon indicating error type
- Detailed but user-friendly message
- Copy error details button
- Close and retry options

## Error Handling Implementation Details

### Backend Error Middleware
```typescript
// Centralized error handler
interface AppError {
  code: string;
  message: string;
  statusCode: number;
  details?: any;
  retryAfter?: number;
}

// Error response format
{
  success: false,
  error: {
    code: "AI_RATE_LIMIT",
    message: "AI service rate limit reached. Please try again in a few minutes",
    statusCode: 429,
    retryAfter: 60 // seconds
  }
}
```

### Frontend Error Modal
```typescript
interface ErrorModalProps {
  isOpen: boolean;
  errorCode: string;
  errorMessage: string;
  errorDetails?: string;
  retryAfter?: number;
  onRetry?: () => void;
  onClose: () => void;
}
```

### Groq AI Specific Error Handling
- Detect rate limit headers from Groq API
- Parse error responses with detailed messages
- Implement exponential backoff (1s, 2s, 4s)
- Log all AI errors for monitoring
- Provide fallback messages for unknown errors
- Handle network timeouts gracefully
- Retry failed requests up to 3 times

## Monitoring & Logging

### Backend Logging
- Winston logger
- Log levels: error, warn, info, debug
- Log rotation
- Error tracking

### Metrics to Track
- Analysis duration
- Repository sizes
- Success/failure rates
- API response times

## Future Enhancements

1. Support for private repositories (OAuth)
2. Compare multiple repositories
3. Historical analysis tracking
4. Code quality metrics
5. Dependency vulnerability scanning
6. Export to PDF/Markdown
7. Team collaboration features
8. API key management for users
9. Custom AI prompts
10. Integration with CI/CD pipelines
11. Multiple AI provider support (fallback options)
12. Real-time analysis progress updates via WebSocket

## Implementation Timeline

**Phase 1: Backend Core (Days 1-3)**
- Project setup
- Git service
- Scanner service
- File analyzer

**Phase 2: AI Integration (Days 4-5)**
- Groq AI API integration (llama-3.3-70b-versatile)
- Prompt engineering
- Response parsing
- Comprehensive error handling

**Phase 3: Backend API (Days 6-7)**
- Express setup
- Routes and controllers
- Middleware
- Error handling

**Phase 4: Frontend Core (Days 8-10)**
- Next.js setup
- UI components
- Tree view
- Styling

**Phase 5: Integration (Days 11-12)**
- API connection
- Error handling
- Loading states

**Phase 6: Polish & Deploy (Days 13-14)**
- Testing
- Documentation
- Deployment
- Bonus features

## Success Criteria

- ✅ Successfully clone and analyze public GitHub repositories
- ✅ Generate accurate AI explanations for files and folders
- ✅ Display tree structure with expand/collapse functionality
- ✅ Handle errors gracefully with user-friendly modal dialogs
- ✅ Proper error handling for AI rate limits and quota exceeded
- ✅ Responsive design works on mobile and desktop
- ✅ Backend deployed on VPS
- ✅ Frontend deployed on Vercel
- ✅ Complete documentation provided
- ✅ Security measures implemented
- ✅ Performance optimized for large repositories