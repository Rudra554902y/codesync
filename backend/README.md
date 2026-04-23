# CodeSync Backend Reference

This document describes:

1. How to run and verify the backend
2. Every backend file and its purpose
3. All route groups, endpoint contracts, required parameters, and response shapes

## Quick Run

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
copy .env.example .env
```

3. Start backend:

```bash
npm start
```

4. Basic checks:

```bash
curl http://localhost:5000/
curl http://localhost:5000/health
```

## Runtime Validation Summary

Validated on: 2026-04-21

- Server started successfully on port 5000
- MongoDB connected successfully
- Root and health endpoints returned 200
- Protected routes returned expected 401 without token (proves route mount + auth middleware wiring)
- File system routes returned functional responses (200/201/400/404 depending on payload)

Fixes applied during validation:

- Added compatibility mount aliases for AI routes at `/api/ai/*` in addition to `/ai/*`
- Fixed call controller param mismatch by accepting both `req.params.id` and `req.params.roomId`

## Backend Structure (File-by-File)

### Root Files

- `.env`: local runtime secrets and environment settings (not committed)
- `.env.example`: template for required environment variables
- `.gitignore`: git ignore patterns for backend
- `agent_logs.json`: persisted AI agent activity log data
- `check-api-keys.js`: utility script to inspect API key state
- `clean-api-keys.js`: utility script to clean API key records
- `debug-api-keys.js`: utility script for API key troubleshooting
- `package.json`: backend dependencies and npm scripts
- `package-lock.json`: exact dependency lockfile
- `README.md`: this backend reference
- `server.js`: Express app bootstrap, middleware, Socket.IO, and route mounting
- `setup-file-explorer.js`: setup helper for file explorer subsystem
- `test-simple-server.js`: small server sanity-check script

### Config

- `config/database.js`: Mongoose connection setup and DB lifecycle event logs

### Middleware

- `middleware/auth.js`: JWT authentication middleware (`authenticate`, `optionalAuth`)

### Routes

- `routes/auth.js`: registration/login/profile/logout and API key CRUD routes
- `routes/user.js`: current user profile update and encrypted API-key management
- `routes/projects.js`: project CRUD, join, activity, messages, and project file-list endpoints
- `routes/rooms.js`: room CRUD/access/join endpoints
- `routes/calls.js`: room call token, call end, history, and active-call endpoints
- `routes/ai.js`: AI request/history/details/delete/stats endpoints
- `routes/agent.js`: AI agent execution and agent utility endpoints
- `routes/files.js`: file versioning endpoints (snapshot/history/revert/compare/delete)
- `routes/filesystem.js`: persisted virtual file tree and file-content endpoints
- `routes/delta.js`: delta engine snapshot/history/rollback/diff/stats endpoints
- `routes/terminal.js`: terminal session and command execution endpoints

### Controllers

- `controllers/AIController.js`: Gemini request handling, interaction history, usage stats
- `controllers/AgentController.js`: autonomous agent tasks, component/page/file actions, logs
- `controllers/CallSessionController.js`: LiveKit token creation and room call session lifecycle
- `controllers/FileSystemController.js`: file tree CRUD and content read/write over JSON-backed storage
- `controllers/FileVersionController.js`: file snapshot/versioning and diff/revert operations
- `controllers/terminalController.js`: terminal session management, command spawn/kill, process limits

### Models

- `models/User.js`: user account schema and auth-related fields
- `models/UserAPIKey.js`: encrypted per-user API key storage
- `models/Project.js`: project metadata, members, join code, settings
- `models/Room.js`: collaborative room state and metadata
- `models/RoomMember.js`: room membership and permissions
- `models/Message.js`: project chat messages
- `models/Activity.js`: project activity timeline records
- `models/File.js`: editable file entity for project files
- `models/FileVersion.js`: historical version snapshots and diff metadata
- `models/DeltaSnapshot.js`: delta-engine snapshots and reconstruction metadata
- `models/CallSession.js`: video call sessions and participant timeline
- `models/AIInteraction.js`: persisted AI request/response usage history

### Services

- `services/AIProviderService.js`: provider abstraction/fallback for AI responses
- `services/AgentService.js`: tool-enabled autonomous agent execution engine
- `services/SocketHandlers.js`: real-time collaboration socket handlers (Yjs/events)
- `services/TerminalSocketHandlers.js`: socket handlers for terminal feature
- `services/YjsManager.js`: Yjs document/collaboration state management

### Delta Engine Services

- `services/DeltaEngine/DeltaManager.js`: orchestrates delta generation, retrieval, rollback, compare
- `services/DeltaEngine/DeltaCompressor.js`: delta compression/decompression logic
- `services/DeltaEngine/DeltaScheduler.js`: periodic maintenance and housekeeping scheduling
- `services/DeltaEngine/DeltaSocketHandlers.js`: socket integration for delta sync events
- `services/DeltaEngine/RedisCache.js`: Redis-backed cache layer for delta operations
- `services/DeltaEngine/utils/checksum.js`: content checksum helpers
- `services/DeltaEngine/utils/diffUtils.js`: diff generation/patch helper functions
- `services/DeltaEngine/utils/timeUtils.js`: time and scheduling utility helpers

### Utilities

- `utils/jwt.js`: JWT sign/verify and token helper logic
- `utils/encryption.js`: API key encryption/decryption helper
- `utils/diffUtil.js`: file diff/hash/stat utilities for versioning

### Tests and Local Fixtures

- `test/yjs-simulation.js`: Yjs simulation test harness
- `projects/src/components/Navbar.js`: project fixture file for terminal/project testing
- `projects/src/components/Navbar.css`: project fixture stylesheet

### Uploads / Runtime Data Files

- `uploads/avatars/*`: uploaded user avatar files
- `uploads/file-structures/*.json`: persisted per-project file tree JSON data

These files are runtime artifacts and can vary by environment.

## Route Contract Reference

Base URL: `http://localhost:5000`

Authentication:

- Protected endpoints require `Authorization: Bearer <token>`
- Standard auth failure response:

```json
{
   "success": false,
   "message": "No token provided. Please authenticate."
}
```

### System Routes

#### `GET /`

- Required params: none
- Response type: `application/json`
- Success 200 shape:

```json
{
   "message": "Collaborative Code Editor Backend",
   "status": "running",
   "version": "1.0.0",
   "timestamp": "ISO_DATE"
}
```

#### `GET /health`

- Required params: none
- Response type: `application/json`
- Success 200 shape:

```json
{
   "status": "ok",
   "mongodb": "connected|disconnected",
   "uptime": 123.45,
   "timestamp": "ISO_DATE"
}
```

### Auth Routes (`/auth`)

#### `POST /auth/signup` and `POST /auth/register`

- Required body: `username` (3-30), `email` (valid), `password` (min 6)
- Optional body: `fullName`
- Success 201: `{ success, message, token, user }`

#### `POST /auth/login`

- Required body: `email`, `password`
- Success 200: `{ success, message, token, user }`
- Fail 401: invalid credentials

#### `GET /auth/me`, `GET /auth/profile`

- Required: bearer token
- Success 200: `{ success, user }`

#### `POST /auth/logout`

- Required: bearer token
- Success 200: `{ success, message }`

#### `GET /auth/api-keys`

- Required: bearer token
- Success 200: `{ success, data: { apiKeys } }`

#### `PUT /auth/api-keys/:provider`

- Required path: `provider in [openai, anthropic, google, groq, freemodel]`
- Required body: `apiKey`
- Success 200: `{ success, message }`

#### `DELETE /auth/api-keys/:provider`

- Required path: `provider`
- Required: bearer token
- Success 200: `{ success, message }`

### User Routes (`/user`)

#### `GET /user/me`

- Required: bearer token
- Success 200: `{ success, data: { user } }`

#### `POST /user/update`

- Required: bearer token
- Optional multipart field: `avatar` (image, max 5MB)
- Optional body: `fullName` (1-100)
- Success 200: `{ success, message, data: { user } }`

#### `POST /user/keys`

- Required: bearer token
- Required body: `provider` (`google` only)
- Optional body: `action` (`set` or `delete`, default `set`)
- Required when `action=set`: `apiKey`
- Success 200: `{ success, message, data: { provider, action, hasKey } }`

### Project Routes (`/projects`)

#### `GET /projects`

- Required: bearer token
- Optional query: `page`, `limit`, `search`
- Success 200: `{ success, data: { projects, pagination } }`

#### `GET /projects/:id`

- Required: bearer token, path `id`
- Success 200: `{ success, data: { project } }`

#### `POST /projects`

- Required: bearer token, body `name`
- Optional body: `description`, `tags`, `settings`
- Success 201: `{ success, message, data: { project } }`

#### `PUT /projects/:id`

- Required: bearer token, owner access
- Optional body: `name`, `description`, `tags`, `settings`
- Success 200: `{ success, message, data: { project } }`

#### `DELETE /projects/:id`

- Required: bearer token, owner access
- Success 200: `{ success, message }` (archives project)

#### `POST /projects/join`

- Required: bearer token, body `code`
- Success 200: `{ success, message, data: { project } }`

#### `GET /projects/:id/activity`

- Required: bearer token, path `id`
- Optional query: `page`, `limit`, `type`
- Success 200: `{ success, data: { activities, pagination } }`

#### `GET /projects/:id/messages`

- Required: bearer token, path `id`
- Optional query: `page`, `limit`, `before` (ISO date)
- Success 200: `{ success, data: { messages, pagination } }`

#### `GET /projects/:id/files`

- Required: bearer token, path `id`
- Success 200: `{ success, data: { files } }`

### Room Routes (`/rooms`)

#### `GET /rooms`

- Required: bearer token
- Optional query: `page`, `limit`, `projectId`
- Success 200: `{ success, data: { rooms, pagination } }`

#### `GET /rooms/:id`

- Required: bearer token, path `id`
- Success 200: `{ success, data: { room, members, myRole } }`

#### `POST /rooms`

- Required: bearer token, body `name`, `projectId`
- Optional body: `description`, `maxMembers`, `password`, `settings`
- Success 201: `{ success, message, data: { room } }`

#### `POST /rooms/:id/join`

- Required: bearer token, path `id`
- Success 200: `{ success, message, data: { room, member } }`

### Call Routes (`/rooms/*`)

#### `POST /rooms/:id/call-token`

- Required: bearer token, path `id` (MongoDB ObjectId)
- Success 200: `{ success, data: { token, url, roomName, callSessionId } }`

#### `POST /rooms/:id/end-call`

- Required: bearer token, path `id`
- Success 200: `{ success, message, data: { callSession } }`

#### `GET /rooms/:id/call-history`

- Required: bearer token, path `id`
- Optional query: `page`, `limit`
- Success 200: `{ success, data: { sessions, pagination } }`

#### `GET /rooms/:id/active-call`

- Required: bearer token, path `id`
- Success 200: `{ success, data: { activeCall } }`

### AI Routes (`/ai` and `/api/ai`)

Both prefixes are valid and mapped to same handlers.

#### `POST /ai/request`

- Required: bearer token, body `prompt`
- Optional body: `model`, `systemPrompt`, `temperature`, `maxTokens`
- Success 200: `{ success, data: { response, provider, model, usage, interactionId, isFallback } }`

#### `GET /ai/history`

- Required: bearer token
- Optional query: `page`, `limit`, `provider`, `startDate`, `endDate`
- Success 200: `{ success, data: { interactions, stats, pagination } }`

#### `GET /ai/interaction/:id`

- Required: bearer token, path `id`
- Success 200: `{ success, data: { interaction } }`

#### `DELETE /ai/interaction/:id`

- Required: bearer token, path `id`
- Success 200: `{ success, message }`

#### `GET /ai/stats`

- Required: bearer token
- Optional query: `period` (`7d` | `30d` | `90d`)
- Success 200: `{ success, data: { period, startDate, endDate, daily, totals } }`

### Agent Routes (`/ai` and `/api/ai`)

#### `POST /ai/agent`

- Required: bearer token, body `command`
- Optional body: `projectRoot`, `model`
- Success 200: `{ success, message, filesCreated, filesModified, filesDeleted, pendingPermissions, details, logs }`

#### `POST /ai/agent/component`

- Required: bearer token
- Expected body: `name`, optional `type`
- Success 200: `{ success: true }`

#### `POST /ai/agent/page`

- Required: bearer token
- Expected body: `name`, optional `route`
- Success 200: `{ success: true }`

#### `POST /ai/agent/modify`

- Required: bearer token
- Expected body: `filePath`, `changes`
- Success 200: `{ success: true }`

#### `GET /ai/agent/logs`

- Required: bearer token
- Success 200: `{ success, data: [...] }`

#### `POST /ai/agent/approve`

- Required: bearer token, body `action`
- Optional body: `projectRoot`
- Success 200: `{ success, message, result, logs }`

### File Version Routes (`/files`)

All endpoints require bearer token and path `:id` as file ObjectId.

#### `POST /files/:id/save-snapshot`

- Required body: `content`
- Optional body: `message`, `tags[]`
- Success 201: `{ success, message, data: { version, stats } }`

#### `GET /files/:id/versions`

- Optional query: `page`, `limit`, `includeAutoSave`
- Success 200: `{ success, data: { file, versions, pagination } }`

#### `GET /files/:id/versions/:versionNumber`

- Required path: `versionNumber >= 1`
- Success 200: `{ success, data: { version } }`

#### `POST /files/:id/revert/:versionNumber`

- Optional body: `createSnapshot` (boolean)
- Success 200: `{ success, message, data: { file, revertedFrom, newVersion, stats } }`

#### `GET /files/:id/compare/:versionA/:versionB`

- Required path: `versionA`, `versionB`
- Success 200: `{ success, data: { versionA, versionB, diff, stats } }`

#### `DELETE /files/:id/versions/:versionNumber`

- Required path: `versionNumber`
- Success 200: `{ success, message }`

### File System Routes (`/api/filesystem`)

Current implementation does not enforce auth middleware.

#### `GET /api/filesystem/:projectId`

- Required path: `projectId`
- Success 200: `{ success, data: <tree> }`

#### `POST /api/filesystem/:projectId/create`

- Required body: `name`, `type` (`file|folder`)
- Optional body: `parentPath` (array), `content` (for files)
- Success 201: `{ success, message, data: <node> }`

#### `PUT /api/filesystem/:projectId/rename`

- Required body: `path` (array), `newName`
- Success 200: `{ success, message, data: { oldName, newName, node } }`

#### `DELETE /api/filesystem/:projectId/delete`

- Required body: `path` (array)
- Success 200: `{ success, message, data: <deletedNode> }`

#### `GET /api/filesystem/:projectId/file`

- Required query: `path` (JSON-encoded array or array value)
- Success 200: `{ success, data: { name, content, id } }`

#### `PUT /api/filesystem/:projectId/file`

- Required body: `path` (array)
- Optional body: `content`
- Success 200: `{ success, message, data: <fileNode> }`

### Delta Routes (`/delta`)

All endpoints require bearer token.

#### `POST /delta/init`

- Required body: `fileId`, `projectId`
- Optional body: `initialContent`
- Success 200: `{ success, snapshot: { snapshotId, versionNumber, checksum, createdAt } }`

#### `POST /delta/snapshot`

- Required body: `projectId`, `fileId`, `newContent`
- Optional body: `oldContent`, `message`, `tags[]`
- Success 200: `{ success, snapshot: {...} }`

#### `GET /delta/history/:fileId`

- Optional query: `limit`, `skip`
- Success 200: `{ success, snapshots: [...], total }`

#### `GET /delta/snapshot/:snapshotId`

- Success 200: `{ success, snapshot: {...} }`

#### `POST /delta/rollback`

- Required body: `fileId`, `snapshotId`
- Success 200: `{ success, content, snapshot, rolledBackFrom }`

#### `GET /delta/content/:fileId`

- Success 200: `{ success, content }`

#### `POST /delta/compare`

- Required body: `snapshotId1`, `snapshotId2`
- Success 200: `{ success, diff: { patch, stats, hasChanges } }`

#### `GET /delta/stats/:fileId`

- Success 200: `{ success, stats }`

#### `POST /delta/cleanup/:fileId`

- Optional body: `keepCount` (default 100)
- Success 200: `{ success, archived }`

#### `GET /delta/since/:fileId/:versionNumber`

- Success 200: `{ success, deltas: [...] }`

### Terminal Routes (`/api/terminal`)

All endpoints require bearer token.

#### `GET /api/terminal/:projectId/sessions`

- Required path: `projectId`
- Success 200: `{ success, data: { sessions } }`

#### `POST /api/terminal/:projectId/create`

- Required body: `terminalId`
- Optional body: `shell` (`powershell|cmd|bash`)
- Success 200: `{ success, data: { terminalId, cwd, shell } }`

#### `POST /api/terminal/:projectId/execute`

- Required body: `terminalId`, `command`
- Success 200: `{ success, data: { terminalId, pid, command } }`

#### `POST /api/terminal/:projectId/kill`

- Required body: `terminalId`
- Success 200: `{ success, message }`

#### `DELETE /api/terminal/:projectId/:terminalId`

- Required path: `projectId`, `terminalId`
- Success 200: `{ success, message }`

## Notes

- Most route handlers return `application/json` with a `success` boolean.
- For validation and auth failures, expected responses are generally 400/401/403/404.
- Socket features (Yjs, terminal events, delta events) are active through Socket.IO on the same host/port.
