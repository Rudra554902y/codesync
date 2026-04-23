import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { BACKEND_URL } from '../../../utils/backendUrl';

const RUN_TIMEOUT_MS = 8000;

export const useCodeRunner = (projectId) => {
  const [isRunning, setIsRunning] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!projectId) return;

    if (!socketRef.current) {
      socketRef.current = io(BACKEND_URL, {
        transports: ['websocket', 'polling'],
      });
    }

    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [projectId]);

  const execute = useCallback(async ({ language, code }) => {
    if (!projectId) {
      return {
        status: 'error',
        time: 0,
        output: '',
        error: 'Project ID missing',
        provider: 'pty',
      };
    }

    const socket = socketRef.current;
    if (!socket) {
      return {
        status: 'error',
        time: 0,
        output: '',
        error: 'Terminal not connected',
        provider: 'pty',
      };
    }

    setIsRunning(true);
    const startedAt = performance.now();
    const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    return new Promise((resolve) => {
      let output = '';
      let error = '';
      let finished = false;

      const finish = (result) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        socket.off('terminal:run-output', handleOutput);
        socket.off('terminal:run-error', handleError);
        socket.off('terminal:run-exit', handleExit);
        setIsRunning(false);
        resolve(result);
      };

      const handleOutput = (payload) => {
        if (payload?.runId !== runId) return;
        output += payload.output || '';
      };

      const handleError = (payload) => {
        if (payload?.runId !== runId) return;
        error = payload.error || 'Execution failed';
      };

      const handleExit = (payload) => {
        if (payload?.runId !== runId) return;

        const duration = Number((performance.now() - startedAt).toFixed(2));
        const status = payload?.code === 0 && !error ? 'success' : 'error';
        const finalError = error || (status === 'error' ? 'Execution failed' : '');

        finish({
          status,
          time: duration,
          output,
          error: finalError,
          provider: 'pty',
        });
      };

      const timer = setTimeout(() => {
        finish({
          status: 'error',
          time: Number((performance.now() - startedAt).toFixed(2)),
          output,
          error: 'Execution timed out',
          provider: 'pty',
        });
      }, RUN_TIMEOUT_MS);

      socket.on('terminal:run-output', handleOutput);
      socket.on('terminal:run-error', handleError);
      socket.on('terminal:run-exit', handleExit);

      socket.emit('terminal:run-code', {
        runId,
        projectId,
        language,
        code,
      });
    });
  }, [projectId]);

  return {
    execute,
    isRunning,
  };
};
