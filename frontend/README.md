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