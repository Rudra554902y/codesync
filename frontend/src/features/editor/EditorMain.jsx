import React, { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import styles from './EditorMain.module.css';
import { EditorToolbar } from './components/EditorToolbar';
import { FileTree } from './components/FileTree';
import { TabBar } from './components/TabBar';
import { MonacoEditorPane } from './components/MonacoEditor';
import { OutputPanel } from './components/OutputPanel';
import { TerminalPanel } from './components/TerminalPanel';
import { useFileTree } from './hooks/useFileTree';
import { useEditorTabs } from './hooks/useEditorTabs';
import { useCodeRunner } from './hooks/useCodeRunner';
import { languageByExtension, monacoDefaults, statusBarDefaults } from './config/editorConfig';

const PANEL_STORAGE_KEY = 'editor_panel_sizes';

const languageFromName = (name) => {
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  return languageByExtension[ext] || 'plaintext';
};

const nowTime = () => new Date().toLocaleTimeString();

export const EditorMain = ({ projectId }) => {
  const { tree, loadTree, getFileContent, saveFileContent, createNode, renameNode, deleteNode } = useFileTree(projectId);
  const { tabs, activeTab, activeTabId, setActiveTabId, openTab, createUntitledTab, updateTab, updateContent, markSaved, closeTab } = useEditorTabs();
  const { execute, isRunning } = useCodeRunner(projectId);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const modelsRef = useRef(new Map());
  const viewStateRef = useRef(new Map());
  const activeTabRef = useRef(null);

  const [theme, setTheme] = useState(monacoDefaults.theme);
  const [fontSize, setFontSize] = useState(monacoDefaults.fontSize);
  const [minimapEnabled, setMinimapEnabled] = useState(true);
  const [outputEntries, setOutputEntries] = useState([]);
  const [bottomTab, setBottomTab] = useState('output');

  const [cursor, setCursor] = useState({ lineNumber: statusBarDefaults.lineNumber, column: statusBarDefaults.column });

  const [leftWidth, setLeftWidth] = useState(260);
  const [bottomHeight, setBottomHeight] = useState(220);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  useEffect(() => {
    const raw = localStorage.getItem(PANEL_STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed.leftWidth === 'number') setLeftWidth(parsed.leftWidth);
      if (typeof parsed.bottomHeight === 'number') setBottomHeight(parsed.bottomHeight);
    } catch {
      // ignore invalid storage
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(PANEL_STORAGE_KEY, JSON.stringify({ leftWidth, bottomHeight }));
  }, [leftWidth, bottomHeight]);

  const activeLanguage = activeTab?.language || 'plaintext';

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const attachModelToEditor = useCallback((tab) => {
    if (!editorRef.current || !monacoRef.current || !tab) return;

    const key = tab.id;
    let model = modelsRef.current.get(key);

    if (!model) {
      const uri = monacoRef.current.Uri.parse(`inmemory://editor/${encodeURIComponent(key)}`);
      model = monacoRef.current.editor.createModel(tab.content || '', tab.language, uri);
      modelsRef.current.set(key, model);
    }

    editorRef.current.setModel(model);

    const savedView = viewStateRef.current.get(key);
    if (savedView) {
      editorRef.current.restoreViewState(savedView);
    }

    editorRef.current.focus();
  }, []);

  useEffect(() => {
    attachModelToEditor(activeTab);
  }, [activeTab, attachModelToEditor]);

  const openFile = useCallback(async (node) => {
    if (!node || node.type !== 'file') return;

    try {
      const content = await getFileContent(node.path);
      openTab({
        name: node.name,
        path: node.path,
        content,
        language: languageFromName(node.name),
      });
    } catch {
      toast.error('File not found');
    }
  }, [getFileContent, openTab]);

  const saveActive = useCallback(async () => {
    const currentTab = activeTabRef.current;
    if (!currentTab) return;

    if (currentTab.isUntitled) {
      toast.error('Save for untitled tabs is not supported yet');
      return;
    }

    try {
      await saveFileContent(currentTab.path, currentTab.content);
      markSaved(currentTab.id);
      toast.success('Saved');
    } catch {
      toast.error('Save failed, please retry');
    }
  }, [markSaved, saveFileContent]);

  const runActive = useCallback(async () => {
    if (!activeTab) return;
    const result = await execute({ language: activeTab.language, code: activeTab.content });

    setOutputEntries((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        language: activeTab.language,
        status: result.status,
        time: result.time,
        output: result.output,
        error: result.error,
        timestamp: nowTime(),
      },
    ]);

    setBottomTab('output');
  }, [activeTab, execute]);

  const handleEditorReady = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    editor.onDidChangeCursorPosition((event) => {
      setCursor({ lineNumber: event.position.lineNumber, column: event.position.column });
    });

    editor.onDidScrollChange(() => {
      const currentTab = activeTabRef.current;
      if (!currentTab) return;
      const state = editor.saveViewState();
      viewStateRef.current.set(currentTab.id, state);
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      saveActive();
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyF, () => {
      editor.getAction('editor.action.formatDocument')?.run();
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Backquote, () => {
      setBottomTab('terminal');
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyW, () => {
      const currentTab = activeTabRef.current;
      if (!currentTab) return;
      handleCloseTab(currentTab.id);
    });

    attachModelToEditor(activeTabRef.current);
  };

  const handleCloseTab = (tabId) => {
    const tab = tabs.find((item) => item.id === tabId);
    if (!tab) return;

    if (tab.isDirty) {
      const ok = window.confirm(`Close ${tab.name}? Unsaved changes will be lost.`);
      if (!ok) return;
    }

    const model = modelsRef.current.get(tabId);
    if (model) {
      model.dispose();
      modelsRef.current.delete(tabId);
    }

    viewStateRef.current.delete(tabId);
    closeTab(tabId);
  };

  const onLanguageChange = (language) => {
    if (!activeTab) return;

    updateTab(activeTab.id, { language });
    const model = modelsRef.current.get(activeTab.id);
    if (model && monacoRef.current) {
      monacoRef.current.editor.setModelLanguage(model, language);
    }
  };

  const onFormat = () => {
    if (!editorRef.current) return;
    editorRef.current.getAction('editor.action.formatDocument')?.run();
  };

  const onCreateNode = async (node, type) => {
    const name = window.prompt(type === 'file' ? 'New file name:' : 'New folder name:');
    if (!name) return;

    const parentPath = node.type === 'folder' ? node.path : node.path.slice(0, -1);

    try {
      await createNode({ name, type, parentPath });
      toast.success(`${type} created`);
    } catch {
      toast.error(`Failed to create ${type}`);
    }
  };

  const onRenameNode = async (node) => {
    const next = window.prompt('Rename to:', node.name);
    if (!next || next === node.name) return;

    try {
      await renameNode({ path: node.path, newName: next });
      toast.success('Renamed');
    } catch {
      toast.error('Rename failed');
    }
  };

  const onDeleteNode = async (node) => {
    const ok = window.confirm(`Delete ${node.name}?`);
    if (!ok) return;

    try {
      await deleteNode(node.path);
      toast.success('Deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  const startTreeResize = (event) => {
    event.preventDefault();

    const onMove = (moveEvent) => {
      const parentBounds = event.currentTarget.parentElement.getBoundingClientRect();
      const next = Math.min(400, Math.max(150, moveEvent.clientX - parentBounds.left));
      setLeftWidth(next);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startBottomResize = (event) => {
    event.preventDefault();

    const container = event.currentTarget.parentElement;
    const bounds = container.getBoundingClientRect();

    const onMove = (moveEvent) => {
      const next = Math.min(bounds.height * 0.6, Math.max(100, bounds.bottom - moveEvent.clientY));
      setBottomHeight(next);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className={styles.root}>
      <EditorToolbar
        language={activeLanguage}
        onLanguageChange={onLanguageChange}
        theme={theme}
        onThemeChange={setTheme}
        fontSize={fontSize}
        onFontSizeChange={(delta) => setFontSize((prev) => Math.min(24, Math.max(10, prev + delta)))}
        onRun={runActive}
        onSave={saveActive}
        onFormat={onFormat}
        isRunning={isRunning}
        minimapEnabled={minimapEnabled}
        onToggleMinimap={() => setMinimapEnabled((prev) => !prev)}
      />

      <div className={styles.body}>
        <div className={styles.treePane} style={{ width: leftWidth }}>
          <FileTree
            tree={tree}
            activeTabId={activeTabId}
            onOpenFile={openFile}
            onCreate={onCreateNode}
            onRename={onRenameNode}
            onDelete={onDeleteNode}
          />
        </div>

        <div className={styles.verticalDivider} onMouseDown={startTreeResize} />

        <div className={styles.editorPane}>
          <TabBar
            tabs={tabs}
            activeTabId={activeTabId}
            onActivate={setActiveTabId}
            onClose={handleCloseTab}
            onNewTab={createUntitledTab}
          />

          <div className={styles.monacoWrap}>
            <MonacoEditorPane
              activeTab={activeTab}
              theme={theme}
              fontSize={fontSize}
              minimapEnabled={minimapEnabled}
              onReady={handleEditorReady}
              onChange={(value) => {
                if (!activeTab) return;
                updateContent(activeTab.id, value);
              }}
            />
          </div>
        </div>
      </div>

      <div className={styles.bottomDivider} onMouseDown={startBottomResize} />

      <div className={styles.bottomPanel} style={{ height: bottomHeight }}>
        <div className={styles.bottomHeader}>
          <div className={styles.bottomTabs}>
            <button
              className={`${styles.bottomTab} ${bottomTab === 'output' ? styles.bottomTabActive : ''}`}
              onClick={() => setBottomTab('output')}
            >
              Output Tab
            </button>
            <button
              className={`${styles.bottomTab} ${bottomTab === 'terminal' ? styles.bottomTabActive : ''}`}
              onClick={() => setBottomTab('terminal')}
            >
              Terminal Tab
            </button>
          </div>
          <button className={styles.bottomTab} onClick={() => setOutputEntries([])}>Clear</button>
        </div>

        <div style={{ flex: 1, minHeight: 0 }}>
          {bottomTab === 'output' ? (
            <OutputPanel entries={outputEntries} onClear={() => setOutputEntries([])} />
          ) : (
            <TerminalPanel projectId={projectId} />
          )}
        </div>
      </div>

      <div className={styles.statusBar}>
        <span>● {activeLanguage}</span>
        <span>Ln {cursor.lineNumber}, Col {cursor.column}</span>
        <span>Spaces: {statusBarDefaults.tabSize}</span>
        <span>{statusBarDefaults.encoding}</span>
        <span>{activeTab?.name || 'No file'}</span>
      </div>
    </div>
  );
};
