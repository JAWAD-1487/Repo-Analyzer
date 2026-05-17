# Fallback System Test Plan

## Overview
The fallback system automatically generates a project tree with line counts when the AI service fails.

## Test Scenarios

### 1. AI Rate Limit Exceeded
**Trigger:** Make multiple requests quickly to exceed rate limits
**Expected:** Fallback response with project tree and line counts
**Response Format:**
```json
{
  "success": true,
  "data": {
    "projectSummary": "Repository contains X files across Y directories...",
    "repository": { ... },
    "treeStructure": [
      {
        "type": "folder",
        "name": "src",
        "path": "src",
        "explanation": "5 files, 2 folders",
        "children": [
          {
            "type": "file",
            "name": "app.ts",
            "path": "src/app.ts",
            "explanation": "120 lines"
          }
        ]
      }
    ],
    "statistics": { ... },
    "warning": "AI analysis unavailable. Generated automatic project structure with line counts."
  }
}
```

### 2. AI Timeout
**Trigger:** Very large repository or slow AI response
**Expected:** Fallback response after timeout

### 3. AI Model Error (500, 502, 503)
**Trigger:** AI service temporarily unavailable
**Expected:** Fallback response

### 4. Empty AI Response
**Trigger:** AI returns empty or invalid JSON
**Expected:** Fallback response

### 5. Token Limit Exceeded
**Trigger:** Repository too large for AI context
**Expected:** Fallback response

## Fallback Features

### ✅ Line Count for Each File
- Counts actual lines in text files
- Shows "Binary or empty file" for binary files
- Handles large files safely (max 10MB)

### ✅ Folder Statistics
- Shows "X files, Y folders" for each directory
- Recursive counting of nested contents

### ✅ Project Summary
- Total files count
- Total folders count
- Total lines of code
- Primary languages detected

### ✅ Safe Handling
- Skips binary files (.exe, .dll, images, videos, etc.)
- Handles permission errors gracefully
- Prevents memory issues with large files

### ✅ Response Format Compatibility
- Maintains exact same JSON structure as AI response
- Frontend UI works without changes
- Warning message indicates fallback mode

## Error Types That Trigger Fallback

1. **AI_RATE_LIMIT** - Rate limit exceeded
2. **AI_QUOTA_EXCEEDED** - Daily quota exceeded
3. **AI_TIMEOUT** - Request timeout
4. **AI_MODEL_ERROR** - Model errors (500, 502, 503)
5. **ECONNABORTED** - Connection aborted
6. **ETIMEDOUT** - Connection timeout
7. **Empty AI Response** - Invalid or empty response

## Error Types That DON'T Trigger Fallback

1. **AI_AUTH_ERROR** - Authentication failed (401, 403)
2. **VALIDATION_ERROR** - Invalid request format
3. **INVALID_URL** - Invalid repository URL
4. **REPO_NOT_FOUND** - Repository not found
5. **SIZE_LIMIT_EXCEEDED** - Repository too large

## Testing Commands

### Manual Test
```bash
# Start the server
cd backend
npm run dev

# Test with a repository
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"repoUrl": "https://github.com/user/repo"}'
```

### Simulate Rate Limit
Make multiple rapid requests to trigger rate limiting, which will activate the fallback.

### Check Logs
Look for these log messages:
- "AI analysis failed, using fallback system"
- "Generating fallback response due to AI failure"
- "Fallback response generated successfully"
- "Analysis completed using fallback system"

## Success Criteria

✅ Fallback activates on AI failures
✅ Line counts are accurate for text files
✅ Binary files are handled safely
✅ Response format matches AI response
✅ Frontend UI displays fallback data correctly
✅ Warning message appears when fallback is used
✅ No crashes or memory issues with large repos
✅ Proper error handling for edge cases

## Example Fallback Output

```
Project Name
├── src/ (15 files, 3 folders)
│   ├── controllers/ (5 files, 0 folders)
│   │   ├── analyze.controller.ts (220 lines)
│   │   └── user.controller.ts (150 lines)
│   ├── services/ (8 files, 0 folders)
│   │   ├── ai.service.ts (670 lines)
│   │   ├── fallback.service.ts (330 lines)
│   │   └── git.service.ts (180 lines)
│   └── app.ts (120 lines)
├── package.json (45 lines)
└── README.md (60 lines)

Summary:
• Total Files: 124
• Total Folders: 18
• Total Lines: 14,320
• Languages: TypeScript, JavaScript, JSON