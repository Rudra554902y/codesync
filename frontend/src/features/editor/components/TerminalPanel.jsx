import React, { useEffect, useRef } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { io } from 'socket.io-client';
import 'xterm/css/xterm.css';
import { BACKEND_URL } from '../../../utils/backendUrl';

export const TerminalPanel = ({ projectId }) => {
  const containerRef = useRef(null);
  const termRef = useRef(null);
  const fitRef = useRef(null);
  const socketRef = useRef(null);
  const terminalIdRef = useRef(`editor-terminal-${Date.now()}`);

  useEffect(() => {
    if (!projectId) return;

    const terminal = new Terminal({
      convertEol: true,
      cursorBlink: true,
      fontSize: 12,
      fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
      theme: {
        background: '#0b0f14',
        foreground: '#e5e7eb',
      },
    });

    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.open(containerRef.current);
    fit.fit();

    termRef.current = terminal;
    fitRef.current = fit;

    const socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    const terminalId = terminalIdRef.current;

    socket.on('connect', () => {
      socket.emit('terminal:create', {
        terminalId,
        projectId,
        shell: 'powershell',
      });

      const dims = fit.proposeDimensions();
      if (dims?.cols && dims?.rows) {
        socket.emit('terminal:resize', {
          terminalId,
          cols: dims.cols,
          rows: dims.rows,
        });
      }
    });

    socket.on('terminal:output', (payload) => {
      if (payload?.terminalId !== terminalId) return;
      terminal.write(payload.output || '');
    });

    socket.on('terminal:created', (payload) => {
      if (payload?.terminalId !== terminalId) return;
      terminal.writeln(`\r\n[terminal ready] ${payload.cwd}`);
    });

    socket.on('terminal:error', (payload) => {
      if (payload?.terminalId !== terminalId) return;
      terminal.writeln(`\r\n[error] ${payload.error}`);
    });

    const onData = terminal.onData((data) => {
      socket.emit('terminal:input', {
        terminalId,
        projectId,
        data,
      });
    });

    const onResize = terminal.onResize(({ cols, rows }) => {
      socket.emit('terminal:resize', {
        terminalId,
        cols,
        rows,
      });
    });

    const handleWindowResize = () => fit.fit();
    window.addEventListener('resize', handleWindowResize);

    return () => {
      onData.dispose();
      onResize.dispose();
      window.removeEventListener('resize', handleWindowResize);
      socket.emit('terminal:close', { terminalId });
      socket.disconnect();
      terminal.dispose();
    };
  }, [projectId]);

  return <div ref={containerRef} style={{ height: '100%', width: '100%' }} />;
};
