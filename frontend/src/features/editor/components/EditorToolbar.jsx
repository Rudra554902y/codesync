import React from 'react';

const themes = ['vs-dark', 'vs-light', 'hc-black'];

export const EditorToolbar = ({
  language,
  onLanguageChange,
  theme,
  onThemeChange,
  fontSize,
  onFontSizeChange,
  onRun,
  onSave,
  onFormat,
  isRunning,
  minimapEnabled,
  onToggleMinimap,
}) => {
  return (
    <div style={{
      height: 42,
      borderBottom: '1px solid var(--vscode-border)',
      background: 'var(--vscode-panel)',
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '0 10px',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
    }}>
      <select value={language} onChange={(e) => onLanguageChange(e.target.value)} style={selectStyle}>
        <option value="plaintext">Plain Text</option>
        <option value="python">Python</option>
        <option value="javascript">JavaScript</option>
        <option value="typescript">TypeScript</option>
        <option value="cpp">C++</option>
        <option value="c">C</option>
        <option value="java">Java</option>
        <option value="go">Go</option>
        <option value="rust">Rust</option>
        <option value="csharp">C#</option>
        <option value="html">HTML</option>
        <option value="css">CSS</option>
        <option value="json">JSON</option>
        <option value="markdown">Markdown</option>
        <option value="php">PHP</option>
        <option value="ruby">Ruby</option>
      </select>

      <select value={theme} onChange={(e) => onThemeChange(e.target.value)} style={selectStyle}>
        {themes.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>

      <button onClick={() => onFontSizeChange(-1)} style={buttonStyle}>-</button>
      <span style={{ minWidth: 24, textAlign: 'center' }}>{fontSize}</span>
      <button onClick={() => onFontSizeChange(1)} style={buttonStyle}>+</button>

      <Divider />

      <button onClick={onRun} disabled={isRunning} style={buttonStyle}>
        {isRunning ? '⏳ Running...' : '▶ Run'}
      </button>
      <button onClick={onSave} style={buttonStyle}>💾 Save</button>

      <Divider />

      <button onClick={onFormat} style={buttonStyle}>Format</button>
      <button onClick={onToggleMinimap} style={buttonStyle}>
        {minimapEnabled ? 'Minimap: On' : 'Minimap: Off'}
      </button>
    </div>
  );
};

const Divider = () => <span style={{ width: 1, height: 20, background: 'var(--vscode-border)' }} />;

const selectStyle = {
  background: 'var(--vscode-bg)',
  color: 'var(--vscode-text)',
  border: '1px solid var(--vscode-border)',
  borderRadius: 4,
  padding: '4px 6px',
};

const buttonStyle = {
  background: 'var(--vscode-bg)',
  color: 'var(--vscode-text)',
  border: '1px solid var(--vscode-border)',
  borderRadius: 4,
  padding: '4px 8px',
  cursor: 'pointer',
};
