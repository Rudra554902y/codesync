# Project Map

This map summarizes the cleaned structure and where to find each major capability.

## Runtime Code

### backend/

- server.js : app entry point
- config/ : database setup
- controllers/ : API and feature controllers
- routes/ : REST route registration
- services/SocketHandlers.js : real-time collaboration events
- services/TerminalSocketHandlers.js : terminal real-time socket handlers
- services/YjsManager.js : Yjs room/document management
- services/DeltaEngine/ : delta sync engine components
- models/ : MongoDB schema models
- middleware/auth.js : auth middleware
- utils/ : auth/encryption/diff helpers

### frontend/

- src/pages/ProjectRoom.jsx : main collaboration workspace
- src/components/VideoChatPanel.jsx : WebRTC video interface
- src/components/TerminalPanel.jsx : terminal UI panel
- src/components/FileExplorer.jsx : file explorer UI
- src/components/AIInterface/ : AI interaction window
- src/components/AIChat/ : ask/agent chat modules
- src/hooks/useSocket.js : socket connection logic
- src/hooks/useDeltaSync.js : delta engine sync logic
- src/stores/useDeltaStore.js : delta state store
- src/services/fileAPI.js : file APIs
- src/utils/api.js : API client

## Supporting Modules

### features/live-cursor-feature/

Reusable live cursor module extracted for modular usage with examples.

## Scripts

### scripts/

- install-delta-engine.ps1
- setup-terminal.ps1
- test-integration.ps1
- test-terminal.ps1

## Documentation

### docs/

Contains all implementation, troubleshooting, architecture, and integration guides copied from the original root.
