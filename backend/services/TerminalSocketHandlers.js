/**
 * Terminal Socket Handlers
 * Real-time terminal communication via Socket.io + node-pty
 */

import path from 'path';
import fs from 'fs';
import os from 'os';
import { randomUUID } from 'crypto';
import * as pty from 'node-pty';

const terminalSessions = new Map();
const runSessions = new Map();

const getProjectDirectory = (projectId) => {
  const projectDir = path.join(process.cwd(), 'projects', projectId);
  if (!fs.existsSync(projectDir)) {
    fs.mkdirSync(projectDir, { recursive: true });
  }
  return projectDir;
};

const getShellForTerminal = (shellType = 'powershell') => {
  const platform = os.platform();

  if (platform === 'win32') {
    if (shellType === 'cmd') {
      return { file: 'cmd.exe', args: [] };
    }

    return { file: 'powershell.exe', args: ['-NoProfile'] };
  }

  if (platform === 'darwin') {
    return { file: 'zsh', args: ['-l'] };
  }

  return { file: 'bash', args: ['-l'] };
};

const getShellForCommand = () => {
  const platform = os.platform();

  if (platform === 'win32') {
    return { file: 'powershell.exe', args: ['-NoProfile', '-Command'] };
  }

  return { file: 'bash', args: ['-lc'] };
};

const getLanguageConfig = (language) => {
  const normalized = (language || '').toLowerCase();

  if (normalized === 'python') {
    return { extension: '.py', run: (filePath) => `python "${filePath}"` };
  }

  if (normalized === 'javascript') {
    return { extension: '.js', run: (filePath) => `node "${filePath}"` };
  }

  if (normalized === 'cpp') {
    return {
      extension: '.cpp',
      run: (filePath, binPath) => `g++ "${filePath}" -o "${binPath}" && "${binPath}"`,
    };
  }

  if (normalized === 'c') {
    return {
      extension: '.c',
      run: (filePath, binPath) => `gcc "${filePath}" -o "${binPath}" && "${binPath}"`,
    };
  }

  return { extension: '.txt', run: () => 'echo Unsupported language' };
};

const createTempSource = async (language, code) => {
  const config = getLanguageConfig(language);
  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'codesync-run-'));
  const filePath = path.join(tempDir, `main${config.extension}`);
  const binPath = path.join(tempDir, os.platform() === 'win32' ? 'main.exe' : 'main');

  await fs.promises.writeFile(filePath, code, 'utf8');

  return {
    tempDir,
    filePath,
    binPath,
    runCommand: config.run(filePath, binPath),
  };
};

const cleanupTempDir = async (tempDir) => {
  if (!tempDir) return;
  try {
    await fs.promises.rm(tempDir, { recursive: true, force: true });
  } catch (error) {
    console.error('[Terminal] Temp cleanup failed:', error.message);
  }
};

export const setupTerminalSockets = (io) => {
  io.on('connection', (socket) => {
    console.log(`[Terminal] Socket connected: ${socket.id}`);

    socket.on('terminal:create', ({ terminalId, projectId, shell = 'powershell' }) => {
      try {
        if (!terminalId || !projectId) {
          socket.emit('terminal:error', {
            terminalId,
            error: 'Terminal ID and project ID are required',
          });
          return;
        }

        const projectDir = getProjectDirectory(projectId);
        const { file, args } = getShellForTerminal(shell);
        const ptyProcess = pty.spawn(file, args, {
          cwd: projectDir,
          env: {
            ...process.env,
            TERM: 'xterm-256color',
          },
          cols: 80,
          rows: 24,
        });

        terminalSessions.set(terminalId, {
          socketId: socket.id,
          projectId,
          ptyProcess,
        });

        socket.join(`project:${projectId}`);

        ptyProcess.onData((data) => {
          socket.emit('terminal:output', { terminalId, output: data });
        });

        ptyProcess.onExit(({ exitCode }) => {
          terminalSessions.delete(terminalId);
          socket.emit('terminal:exit', { terminalId, code: exitCode });
        });

        socket.emit('terminal:created', { terminalId, cwd: projectDir });
      } catch (error) {
        console.error('[Terminal] Create error:', error);
        socket.emit('terminal:error', { terminalId, error: error.message });
      }
    });

    socket.on('terminal:input', ({ terminalId, data }) => {
      const session = terminalSessions.get(terminalId);
      if (!session) return;
      session.ptyProcess.write(data);
    });

    socket.on('terminal:resize', ({ terminalId, cols, rows }) => {
      const session = terminalSessions.get(terminalId);
      if (!session) return;
      if (Number.isInteger(cols) && Number.isInteger(rows)) {
        session.ptyProcess.resize(cols, rows);
      }
    });

    socket.on('terminal:execute', ({ terminalId, command }) => {
      const session = terminalSessions.get(terminalId);
      if (!session) return;
      if (!command) return;
      session.ptyProcess.write(`${command}\r`);
    });

    socket.on('terminal:kill', ({ terminalId }) => {
      const session = terminalSessions.get(terminalId);
      if (!session) return;
      session.ptyProcess.write('\x03');
    });

    socket.on('terminal:close', ({ terminalId }) => {
      const session = terminalSessions.get(terminalId);
      if (!session) return;
      session.ptyProcess.kill();
      terminalSessions.delete(terminalId);
    });

    socket.on('terminal:run-code', async ({ runId, projectId, language, code }) => {
      const resolvedRunId = runId || randomUUID();

      try {
        if (!projectId || !code) {
          socket.emit('terminal:run-error', {
            runId: resolvedRunId,
            error: 'Project ID and code are required',
          });
          return;
        }

        const projectDir = getProjectDirectory(projectId);
        const { tempDir, runCommand } = await createTempSource(language, code);
        const { file, args } = getShellForCommand();

        const ptyProcess = pty.spawn(file, [...args, runCommand], {
          cwd: projectDir,
          env: {
            ...process.env,
            TERM: 'xterm-256color',
          },
          cols: 80,
          rows: 24,
        });

        // 30 second timeout for code execution
        const timeoutId = setTimeout(() => {
          if (!runSessions.has(resolvedRunId)) return;
          console.log(`[Terminal] Killing runId ${resolvedRunId} - timeout (30s)`);
          ptyProcess.write('\x03');
          setTimeout(() => ptyProcess.kill(), 150);
          socket.emit('terminal:run-error', {
            runId: resolvedRunId,
            error: 'Execution timed out (30s)',
          });
        }, 30000);

        // Windows node-pty warning
        if (os.platform() === 'win32') {
          console.log('[Terminal] Windows detected - ensure `npm rebuild node-pty` was run');
        }

        runSessions.set(resolvedRunId, {
          ptyProcess,
          timeoutId,
          tempDir,
        });

        ptyProcess.onData((data) => {
          socket.emit('terminal:run-output', {
            runId: resolvedRunId,
            output: data,
          });
        });

        ptyProcess.onExit(async ({ exitCode }) => {
          const session = runSessions.get(resolvedRunId);
          if (session) {
            clearTimeout(session.timeoutId);
            runSessions.delete(resolvedRunId);
          }

          await cleanupTempDir(tempDir);

          socket.emit('terminal:run-exit', {
            runId: resolvedRunId,
            code: exitCode,
          });
        });
      } catch (error) {
        console.error('[Terminal] Run error:', error);
        socket.emit('terminal:run-error', {
          runId: resolvedRunId,
          error: error.message,
        });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Terminal] Socket disconnected: ${socket.id}`);

      for (const [terminalId, session] of terminalSessions.entries()) {
        if (session.socketId === socket.id) {
          session.ptyProcess.kill();
          terminalSessions.delete(terminalId);
        }
      }
    });
  });
};

export default setupTerminalSockets;
