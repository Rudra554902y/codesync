import React, { useState } from 'react';
import { extensionIconMap } from '../config/editorConfig';

const getExt = (name) => (name.includes('.') ? name.split('.').pop().toLowerCase() : '');

const Node = ({ node, activeTabId, expandedIds, onToggle, onOpen, onContext }) => {
  const isFolder = node.type === 'folder';
  const expanded = expandedIds.has(node.id);
  const ext = getExt(node.name);
  const icon = isFolder ? (expanded ? '📂' : '📁') : (extensionIconMap[ext] || '📄');
  const active = activeTabId === node.path.join('/');

  return (
    <div>
      <div
        onClick={() => {
          if (isFolder) {
            onToggle(node.id);
          } else {
            onOpen(node);
          }
        }}
        onContextMenu={(e) => onContext(e, node)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 8px',
          cursor: 'pointer',
          background: active ? 'rgba(59,130,246,0.2)' : 'transparent',
        }}
      >
        <span>{isFolder ? (expanded ? '⌄' : '›') : ' '}</span>
        <span>{icon}</span>
        <span>{node.name}</span>
      </div>
      {isFolder && expanded ? (
        <div style={{ paddingLeft: 16 }}>
          {(node.children || []).map((child) => (
            <Node
              key={child.id}
              node={child}
              activeTabId={activeTabId}
              expandedIds={expandedIds}
              onToggle={onToggle}
              onOpen={onOpen}
              onContext={onContext}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
};

export const FileTree = ({
  tree,
  activeTabId,
  onOpenFile,
  onCreate,
  onRename,
  onDelete,
}) => {
  const [expandedIds, setExpandedIds] = useState(() => new Set(['root']));
  const [menu, setMenu] = useState(null);

  const toggle = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleContext = (event, node) => {
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY, node });
  };

  if (!tree) {
    return <div style={{ padding: 10, color: 'var(--vscode-textMuted)' }}>Loading files...</div>;
  }

  return (
    <div style={{ height: '100%', position: 'relative', overflow: 'auto' }} onClick={() => setMenu(null)}>
      <Node
        node={tree}
        activeTabId={activeTabId}
        expandedIds={expandedIds}
        onToggle={toggle}
        onOpen={onOpenFile}
        onContext={handleContext}
      />

      {menu ? (
        <div style={{
          position: 'fixed',
          left: menu.x,
          top: menu.y,
          background: 'var(--vscode-panel)',
          border: '1px solid var(--vscode-border)',
          borderRadius: 4,
          boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
          zIndex: 100,
          minWidth: 130,
        }}>
          <MenuItem onClick={() => { onCreate(menu.node, 'file'); setMenu(null); }}>New File</MenuItem>
          <MenuItem onClick={() => { onCreate(menu.node, 'folder'); setMenu(null); }}>New Folder</MenuItem>
          <MenuItem onClick={() => { onRename(menu.node); setMenu(null); }}>Rename</MenuItem>
          <MenuItem onClick={() => { onDelete(menu.node); setMenu(null); }}>Delete</MenuItem>
        </div>
      ) : null}
    </div>
  );
};

const MenuItem = ({ children, onClick }) => (
  <button
    onClick={onClick}
    style={{
      display: 'block',
      width: '100%',
      textAlign: 'left',
      border: 'none',
      background: 'transparent',
      color: 'var(--vscode-text)',
      padding: '8px 10px',
      cursor: 'pointer',
    }}
  >
    {children}
  </button>
);
