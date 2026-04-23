import React from 'react';
import { extensionIconMap } from '../config/editorConfig';

const getExt = (name) => (name.includes('.') ? name.split('.').pop().toLowerCase() : '');

export const TabBar = ({ tabs, activeTabId, onActivate, onClose, onNewTab }) => {
  return (
    <div style={{
      height: 36,
      borderBottom: '1px solid var(--vscode-border)',
      background: 'var(--vscode-panel)',
      display: 'flex',
      alignItems: 'center',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
    }}>
      {tabs.map((tab) => {
        const ext = getExt(tab.name);
        const icon = extensionIconMap[ext] || '📄';
        const active = tab.id === activeTabId;

        return (
          <div
            key={tab.id}
            onClick={() => onActivate(tab.id)}
            onAuxClick={(e) => {
              if (e.button === 1) onClose(tab.id);
            }}
            style={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '0 10px',
              borderRight: '1px solid var(--vscode-border)',
              background: active ? 'var(--vscode-bg)' : 'transparent',
              cursor: 'pointer',
            }}
          >
            <span>{icon}</span>
            <span>{tab.name}</span>
            {tab.isDirty && <span style={{ color: '#f59e0b' }}>●</span>}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClose(tab.id);
              }}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--vscode-textMuted)',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              ×
            </button>
          </div>
        );
      })}
      <button onClick={onNewTab} style={{ marginLeft: 8, border: 'none', background: 'transparent', color: 'var(--vscode-text)', cursor: 'pointer' }}>+</button>
    </div>
  );
};
