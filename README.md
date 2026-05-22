# GitHub Repository Analyzer - Frontend

A modern, beautiful frontend application for analyzing GitHub repositories and visualizing their structure with AI-powered insights.

## Tech Stack

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Framer Motion** - Smooth animations
- **Lucide React** - Beautiful icons
- **Axios** - HTTP client

## Features

- 🎨 Modern glassmorphism UI with dark theme
- 🌳 Interactive tree visualization with expand/collapse
- ⚡ Real-time repository analysis
- 📱 Fully responsive design
- 🎭 Smooth animations and transitions
- 🔍 File type detection with custom icons
- 📋 Copy results to clipboard
- ⚠️ Comprehensive error handling
- 🚀 Fast and optimized

## Prerequisites

- Node.js 18+ installed
- Backend server running on port 5000

## Installation

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Update `.env` if needed:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## Development

Run the development server:
```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

## Build

Build for production:
```bash
npm run build
```

Start production server:
```bash
npm start
```

## Project Structure

```
frontend/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Main page
│   │   └── globals.css        # Global styles
│   ├── components/            # React components
│   │   ├── Header.tsx         # App header
│   │   ├── SearchBar.tsx      # Repository URL input
│   │   ├── LoadingAnimation.tsx # Loading state
│   │   ├── ResultDisplay.tsx  # Results container
│   │   ├── TreeView.tsx       # Tree renderer
│   │   ├── FolderNode.tsx     # Folder component
│   │   ├── FileNode.tsx       # File component
│   │   └── ErrorModal.tsx     # Error display
│   ├── services/              # API services
│   │   └── api.service.ts     # Backend API client
│   └── types/                 # TypeScript types
│       └── index.ts           # Type definitions
├── public/                    # Static assets
├── package.json              # Dependencies
├── tsconfig.json             # TypeScript config
├── tailwind.config.ts        # Tailwind config
├── next.config.js            # Next.js config
└── postcss.config.js         # PostCSS config
```

## Component Overview

### Header
- Displays app name and logo
- Animated sparkles effect
- Gradient text styling

### SearchBar
- GitHub URL input validation
- Example repository buttons
- Loading state handling
- Keyboard support (Enter key)

### LoadingAnimation
- Animated loading indicators
- Progress steps display
- Smooth transitions

### TreeView
- Recursive tree rendering
- Handles nested structures
- Efficient rendering

### FolderNode
- Expandable/collapsible folders
- Animated chevron rotation
- Folder open/close icons
- Recursive children rendering

### FileNode
- File type detection
- Custom icons per file type
- Inline explanations
- Proper indentation

### ResultDisplay
- Tree structure display
- Copy to clipboard
- AI generation warning
- Timestamp display

### ErrorModal
- Error message display
- Status code information
- Special handling for 20MB limit
- Server connection errors

## API Integration

The frontend connects to the backend API:

**Endpoint:** `POST /api/analyze`

**Request:**
```json
{
  "repoUrl": "https://github.com/username/repo"
}
```

**Response:**
```json
{
  "success": true,
  "treeStructure": [...],
  "aiGenerated": true,
  "repoUrl": "https://github.com/username/repo",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Styling

The application uses:
- **Tailwind CSS** for utility classes
- **Custom CSS** for animations
- **Glassmorphism** effects
- **Gradient** accents
- **Dark theme** throughout

### Color Scheme
- Background: `#0a0a0f`
- Surface: `#1a1a2e`
- Primary: `#6366f1` (Indigo)
- Secondary: `#8b5cf6` (Purple)
- Accent: `#ec4899` (Pink)

## Features in Detail

### Tree Visualization
- Recursive rendering of folder/file structure
- Automatic indentation based on depth
- Expand/collapse folders with animation
- File type icons
- Inline explanations

### Error Handling
- Invalid URL validation
- Backend connection errors
- 20MB repository size limit warning
- Server error messages
- User-friendly error modal

### Responsive Design
- Mobile-first approach
- Breakpoint optimizations
- Touch-friendly interactions
- Scrollable tree view

### Performance
- Efficient re-renders
- Lazy loading animations
- Optimized tree recursion
- Smooth 60fps animations

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Troubleshooting

### Backend Connection Error
Ensure the backend server is running:
```bash
cd backend
npm run dev
```

### TypeScript Errors
Install dependencies:
```bash
npm install
```

### Port Already in Use
Change the port in package.json:
```json
"dev": "next dev -p 3001"
```

## Contributing

1. Follow the existing code style
2. Use TypeScript for all new files
3. Add proper type definitions
4. Test on multiple browsers
5. Ensure responsive design

## License

MIT License - See backend for details


# GitHub Repository Analyzer - Backend

AI-powered GitHub repository analyzer backend using Express.js, TypeScript, and Groq AI (llama-3.3-70b-versatile model).

## Features

- 🚀 Clone and analyze GitHub repositories
- 🤖 AI-powered explanations using Groq AI
- 📊 Directory structure scanning
- 🔍 Important file detection
- 🛡️ Security middleware (Helmet, CORS, Rate Limiting)
- 📝 Comprehensive logging with Winston
- 🧹 Automatic cleanup of temporary files
- ⚡ TypeScript for type safety
- 🔄 Retry logic with exponential backoff

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **AI**: Groq SDK (llama-3.3-70b-versatile)
- **Git**: simple-git
- **Validation**: Zod
- **Logging**: Winston
- **Security**: Helmet, CORS, express-rate-limit

## Prerequisites

- Node.js 18.x or higher
- npm 9.x or higher
- Git installed on the system
- Groq API key ([Get one here](https://console.groq.com))

## Installation

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Environment Configuration

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

Edit `.env` and add your configuration:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Groq AI Configuration (REQUIRED)
GROQ_API_KEY=gsk_your_groq_api_key_here
GROQ_MODEL=meta-llama/llama-4-scout-17b-16e-instruct

# CORS Configuration
FRONTEND_URL=http://localhost:3000

# Repository Limits
MAX_REPO_SIZE_MB=20
CLONE_TIMEOUT_MS=300000

# Temporary Directory
TEMP_DIR=./temp

# Rate Limiting
RATE_LIMIT_WINDOW_MS=3600000
RATE_LIMIT_MAX_REQUESTS=10

# Logging
LOG_LEVEL=info

# AI Service Configuration
AI_MAX_RETRIES=3
AI_RETRY_DELAY_MS=1000
AI_TIMEOUT_MS=60000
```

**Important**: You must set `GROQ_API_KEY` to use the application.

## Development

### Start Development Server

```bash
npm run dev
```

The server will start on `http://localhost:5000` with hot-reload enabled.

### Build for Production

```bash
npm run build
```

### Start Production Server

```bash
npm start
```

## API Endpoints

### 1. Analyze Repository

**POST** `/api/analyze`

Analyzes a GitHub repository and returns AI-generated explanations.

**Request Body:**
```json
{
  "repoUrl": "https://github.com/username/repository"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "projectSummary": "Brief project description",
    "repository": {
      "name": "repository-name",
      "url": "https://github.com/username/repository",
      "language": "JavaScript",
      "size": "2.5 MB",
      "frameworks": ["React", "Express"]
    },
    "treeStructure": [
      {
        "type": "folder",
        "name": "src",
        "path": "src",
        "explanation": "Main source code directory",
        "children": [...]
      }
    ],
    "statistics": {
      "totalFiles": 45,
      "totalFolders": 12,
      "languages": ["JavaScript", "TypeScript"],
      "totalSize": 2621440
    },
    "rawAIResponse": "Full AI analysis text"
  }
}
```

### 2. Health Check

**GET** `/api/health`

Returns server health status.

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-01T00:00:00.000Z",
    "uptime": 3600,
    "environment": "development",
    "tempDirectories": 2,
    "oldDirectories": 0,
    "tempStorageSize": "10.5 MB"
  }
}
```

### 3. API Information

**GET** `/api/info`

Returns API information and limits.

**Response:**
```json
{
  "success": true,
  "data": {
    "name": "GitHub Repository Analyzer API",
    "version": "1.0.0",
    "description": "AI-powered GitHub repository analyzer using Groq AI",
    "endpoints": {
      "analyze": "POST /api/analyze",
      "health": "GET /api/health",
      "info": "GET /api/info"
    },
    "limits": {
      "maxRepoSizeMB": 500,
      "rateLimitPerHour": 10
    }
  }
}
```

## Testing the API

### Using cURL

```bash
# Analyze a repository
curl -X POST http://localhost:5000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"repoUrl": "https://github.com/vercel/next.js"}'

# Health check
curl http://localhost:5000/api/health

# API info
curl http://localhost:5000/api/info
```

### Using Postman or Thunder Client

1. Create a new POST request to `http://localhost:5000/api/analyze`
2. Set header: `Content-Type: application/json`
3. Set body (raw JSON):
```json
{
  "repoUrl": "https://github.com/facebook/react"
}
```
4. Send the request

## Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── env.config.ts          # Environment configuration
│   ├── controllers/
│   │   └── analyze.controller.ts  # Request handlers
│   ├── services/
│   │   ├── git.service.ts         # Repository cloning
│   │   ├── scanner.service.ts     # Directory scanning
│   │   ├── fileAnalyzer.service.ts # Important file detection
│   │   ├── ai.service.ts          # Groq AI integration
│   │   └── cleanup.service.ts     # Temp directory cleanup
│   ├── middleware/
│   │   ├── errorHandler.ts        # Global error handling
│   │   ├── rateLimiter.ts         # Rate limiting
│   │   └── validator.ts           # Input validation
│   ├── routes/
│   │   └── analyze.routes.ts      # API routes
│   ├── types/
│   │   └── index.ts               # TypeScript types
│   ├── utils/
│   │   ├── helpers.ts             # Utility functions
│   │   └── logger.ts              # Winston logger
│   └── server.ts                  # Express server setup
├── temp/                          # Temporary clone directory
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "statusCode": 400,
    "details": {},
    "retryAfter": 60
  }
}
```

### Error Codes

- `INVALID_URL` - Invalid GitHub repository URL
- `REPO_NOT_FOUND` - Repository not found or is private
- `CLONE_TIMEOUT` - Repository cloning timed out
- `SIZE_LIMIT_EXCEEDED` - Repository size exceeds limit
- `AI_RATE_LIMIT` - AI service rate limit reached
- `AI_QUOTA_EXCEEDED` - AI service quota exceeded
- `AI_AUTH_ERROR` - AI service authentication failed
- `AI_MODEL_ERROR` - AI model encountered an error
- `AI_TIMEOUT` - AI analysis timed out
- `GIT_ERROR` - Failed to clone repository
- `INTERNAL_ERROR` - Internal server error

## Security Features

- **Helmet.js**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: 10 requests per hour per IP
- **Input Validation**: Zod schema validation
- **Path Sanitization**: Prevent path traversal attacks
- **Size Limits**: Maximum 20MB repository size
- **Timeout Protection**: 5-minute clone timeout

## AI Rate Limits (Strictly Enforced)

The backend enforces strict rate limits for the Groq AI API:

- **Requests per minute**: 30
- **Requests per day**: 250
- **Tokens per minute**: 70,000

These limits are tracked in real-time and requests are rejected **before** calling the AI API if limits would be exceeded.

## Error Handling Strategy

### Non-Retryable Errors (4xx)

The following errors are **never retried** and are returned directly to the frontend:

- **400 Bad Request**: Invalid syntax, message too large, malformed request
- **401 Unauthorized**: Invalid or missing API key
- **403 Forbidden**: Missing permissions
- **404 Not Found**: Invalid endpoint or missing resource
- **413 Request Entity Too Large**: Request body too large
- **422 Unprocessable Entity**: Semantic issues, invalid request structure
- **499 Request Cancelled**: Request cancelled by client

### Retryable Errors (5xx and specific codes)

The following errors are retried with exponential backoff (2s, 5s, 10s):

- **429 Too Many Requests**: Rate limit exceeded
- **498 Flex Tier Capacity Exceeded**: Provider capacity full
- **500 Internal Server Error**: Server error
- **502 Bad Gateway**: Gateway error
- **503 Service Unavailable**: Service temporarily unavailable

Maximum retries: 3 attempts

## Logging

Logs are written to:
- Console (all environments)
- `logs/error.log` (production only)
- `logs/combined.log` (production only)

Log levels: `error`, `warn`, `info`, `http`, `debug`

## Cleanup

The server automatically cleans up temporary directories:
- Every 30 minutes (scheduled cleanup)
- Directories older than 1 hour are removed
- On server shutdown (graceful cleanup)

## Troubleshooting

### "Cannot find module" errors

Install dependencies:
```bash
npm install
```

### "GROQ_API_KEY is required" error

Set your Groq API key in `.env`:
```env
GROQ_API_KEY=gsk_your_actual_api_key_here
```

### Port already in use

Change the port in `.env`:
```env
PORT=5001
```

### Git clone fails

Ensure Git is installed:
```bash
git --version
```

### Rate limit errors

Wait for the rate limit window to reset (1 hour) or adjust limits in `.env`.

## Production Deployment

### Using PM2

```bash
# Install PM2
npm install -g pm2

# Build the project
npm run build

# Start with PM2
pm2 start dist/server.js --name github-analyzer

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

### Environment Variables for Production

```env
NODE_ENV=production
PORT=5000
GROQ_API_KEY=your_production_key
FRONTEND_URL=https://your-frontend-domain.com
LOG_LEVEL=warn
```

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
