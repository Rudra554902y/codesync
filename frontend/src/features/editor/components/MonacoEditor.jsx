import React, { useEffect, useMemo } from 'react';
import Editor from '@monaco-editor/react';
import { monacoDefaults } from '../config/editorConfig';

export const MonacoEditorPane = ({
  activeTab,
  theme,
  fontSize,
  minimapEnabled,
  onReady,
  onChange,
}) => {
  const options = useMemo(() => ({
    ...monacoDefaults,
    fontSize,
    minimap: { enabled: minimapEnabled },
  }), [fontSize, minimapEnabled]);

  useEffect(() => {
    return () => {
      // Model disposal is handled by parent hook on tab close.
    };
  }, []);

  if (!activeTab) {
    return (
      <div style={{
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--vscode-textMuted)',
      }}>
        Select or create a file to start editing.
      </div>
    );
  }

  return (
    <Editor
      height="100%"
      defaultLanguage={activeTab.language}
      defaultValue={activeTab.content}
      theme={theme}
      options={options}
      onMount={onReady}
      onChange={(value) => onChange(value ?? '')}
    />
  );
};
