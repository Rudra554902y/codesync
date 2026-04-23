import React, { useEffect, useRef } from 'react';

export const OutputPanel = ({ entries, onClear }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [entries]);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        height: 34,
        borderBottom: '1px solid var(--vscode-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 10px',
      }}>
        <strong>Output</strong>
        <button onClick={onClear} style={btn}>Clear</button>
      </div>
      <div ref={containerRef} style={{
        flex: 1,
        overflow: 'auto',
        background: '#0b0f14',
        padding: 10,
        fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
        fontSize: 12,
      }}>
        {entries.map((entry) => (
          <div key={entry.id} style={{ marginBottom: 10 }}>
            <div style={{ color: '#9ca3af', marginBottom: 4 }}>
              [{entry.language}] [{entry.status}] [{entry.time}ms] {entry.timestamp}
            </div>
            {entry.output ? <pre style={{ color: '#22c55e', margin: 0, whiteSpace: 'pre-wrap' }}>{entry.output}</pre> : null}
            {entry.error ? <pre style={{ color: '#ef4444', margin: 0, whiteSpace: 'pre-wrap' }}>{entry.error}</pre> : null}
            {!entry.output && !entry.error ? <pre style={{ color: '#9ca3af', margin: 0 }}>No output.</pre> : null}
          </div>
        ))}
      </div>
    </div>
  );
};

const btn = {
  border: '1px solid var(--vscode-border)',
  borderRadius: 4,
  background: 'var(--vscode-bg)',
  color: 'var(--vscode-text)',
  padding: '4px 8px',
  cursor: 'pointer',
};
