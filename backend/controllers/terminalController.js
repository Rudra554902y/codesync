import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Store active terminal sessions
const terminalSessions = new Map();
const processMap = new Map();

// Maximum concurrent processes per user
const MAX_PROCESSES_PER_USER = 3;

// Command execution timeout (2 minutes)
const EXECUTION_TIMEOUT = 120000;

/**
 * Sanitize and validate command
 */
// Disabled REST endpoints - use Socket.IO instead
export const createTerminal = async (_req, res) => {
  res.status(410).json({
    success: false,
    message: 'Terminal REST endpoints are disabled. Use Socket.IO terminal events instead.',
  });
};

export const executeCommand = async (_req, res) => {
  res.status(410).json({
    success: false,
    message: 'Terminal REST endpoints are disabled. Use Socket.IO terminal events instead.',
  });
};

export const killProcess = async (_req, res) => {
  res.status(410).json({
    success: false,
    message: 'Terminal REST endpoints are disabled. Use Socket.IO terminal events instead.',
  });
};


/**
 * Close Terminal Session
 */
export const closeTerminal = async (req, res) => {
  try {
    const { projectId, terminalId } = req.params;
    const userId = req.user.id;

    const session = terminalSessions.get(terminalId);
    
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Terminal session not found',
      });
    }

    // Verify user owns this terminal
    if (session.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    // Kill any running process
    if (processMap.has(terminalId)) {
      try {
        const proc = processMap.get(terminalId);
        process.kill(proc.pid);
      } catch (error) {
        // Process might already be dead
      }
      processMap.delete(terminalId);
    }

    // Remove session
    terminalSessions.delete(terminalId);

    res.json({
      success: true,
      message: 'Terminal closed successfully',
    });
  } catch (error) {
    console.error('Error closing terminal:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to close terminal',
    });
  }
};

/**
 * Get Terminal Sessions
 */
export const getTerminalSessions = async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;

    const sessions = Array.from(terminalSessions.values()).filter(
      (session) => session.projectId === projectId && session.userId === userId
    );

    res.json({
      success: true,
      data: {
        sessions: sessions.map((s) => ({
          id: s.id,
          shell: s.shell,
          cwd: s.cwd,
          createdAt: s.createdAt,
          hasActiveProcess: processMap.has(s.id),
        })),
      },
    });
  } catch (error) {
    console.error('Error getting terminal sessions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get terminal sessions',
    });
  }
};

/**
 * Cleanup on process exit
 */
process.on('exit', () => {
  // Kill all child processes
  for (const [terminalId, processInfo] of processMap.entries()) {
    try {
      process.kill(processInfo.pid);
    } catch (error) {
      // Ignore errors during cleanup
    }
  }
});
