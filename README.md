# CodeSync 2.0

Clean, organized project structure for CodeSync.ai with all core features preserved from the original implementation.

## Folder Structure

- backend/ : Express + Socket.IO + MongoDB backend
- frontend/ : Vite + React frontend
- features/live-cursor-feature/ : extracted live cursor module and examples
- tests/testsprite_tests/ : test artifacts
- scripts/ : helper PowerShell scripts
- docs/ : implementation and integration documentation collected from the original project
- mcp.json : MCP configuration

## Features Included

- Authentication and user profile flows
- Project and room management
- Real-time collaborative editor (Socket.IO + Yjs)
- Video chat integration
- Chat panel integration
- AI assistant and agent flows
- Delta engine sync/versioning modules
- File explorer and file version support
- Terminal integration UI/backend handlers

## Quick Start

### 1) Backend setup

1. Open backend/.env.example
2. Create backend/.env using the same keys
3. Fill in required values, especially:
   - MONGODB_URI
   - JWT_SECRET
   - GEMINI_API_KEY (if AI features are used)
   - CORS_ORIGIN / frontend URL values

Install and run:

```powershell
cd backend
npm install
npm start
```

### 2) Frontend setup

1. Open frontend/.env.example
2. Create frontend/.env
3. Set VITE_API_URL to your backend URL (for local: http://localhost:5000)

Install and run:

```powershell
cd frontend
npm install
npm run dev
```

### 3) Optional build validation

```powershell
cd frontend
npm run build
```

## Validation Performed During Restructure

- frontend build passes successfully in CODESYNC2.0
- backend entry file syntax check passes in CODESYNC2.0
- backend startup runs but requires environment variables (MONGODB_URI was not set)

## Notes

- The original folder chaos was reduced by separating runtime code from docs and scripts.
- The video-chat-feature-extracted folder from the repository root is a standalone demo/extraction and is not required for main runtime.
- If desired, this folder can be used as the new primary project root for further development.
