export const monacoDefaults = {
  theme: 'vs-dark',
  fontSize: 14,
  fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
  fontLigatures: true,
  automaticLayout: true,
  minimap: { enabled: true },
  scrollBeyondLastLine: false,
  formatOnPaste: true,
  formatOnType: true,
  autoClosingBrackets: 'always',
  autoClosingQuotes: 'always',
  wordWrap: 'on',
  lineNumbers: 'on',
  renderLineHighlight: 'all',
  cursorBlinking: 'smooth',
  smoothScrolling: true,
  mouseWheelZoom: true,
  tabSize: 2,
  quickSuggestions: true,
};

export const languageByExtension = {
  py: 'python',
  js: 'javascript',
  ts: 'typescript',
  cpp: 'cpp',
  c: 'c',
  java: 'java',
  go: 'go',
  rs: 'rust',
  cs: 'csharp',
  html: 'html',
  css: 'css',
  json: 'json',
  md: 'markdown',
  php: 'php',
  rb: 'ruby',
  kt: 'kotlin',
  swift: 'swift',
};

export const extensionIconMap = {
  py: '🐍',
  js: '📜',
  ts: '🔷',
  cpp: '⚙️',
  c: '⚙️',
  json: '{}',
  md: '📝',
  html: '🌐',
  css: '🎨',
};

export const glotLanguageMap = {
  python: { lang: 'python', file: 'main.py' },
  javascript: { lang: 'javascript', file: 'main.js' },
  typescript: { lang: 'typescript', file: 'main.ts' },
  cpp: { lang: 'cpp', file: 'main.cpp' },
  c: { lang: 'c', file: 'main.c' },
  java: { lang: 'java', file: 'Main.java' },
  go: { lang: 'go', file: 'main.go' },
  rust: { lang: 'rust', file: 'main.rs' },
  ruby: { lang: 'ruby', file: 'main.rb' },
  php: { lang: 'php', file: 'main.php' },
  csharp: { lang: 'csharp', file: 'main.cs' },
};

export const terminalRunnable = new Set(['python', 'javascript']);

export const statusBarDefaults = {
  lineNumber: 1,
  column: 1,
  tabSize: 2,
  encoding: 'UTF-8',
};
