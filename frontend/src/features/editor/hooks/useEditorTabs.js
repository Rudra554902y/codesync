import { useCallback, useMemo, useState } from 'react';

const createTabId = (path) => path.join('/');

export const useEditorTabs = () => {
  const [tabs, setTabs] = useState([]);
  const [activeTabId, setActiveTabId] = useState(null);

  const activeTab = useMemo(() => tabs.find((tab) => tab.id === activeTabId) || null, [tabs, activeTabId]);

  const openTab = useCallback((payload) => {
    const id = createTabId(payload.path);

    setTabs((prev) => {
      const existing = prev.find((tab) => tab.id === id);
      if (existing) {
        return prev;
      }

      return [
        ...prev,
        {
          id,
          name: payload.name,
          path: payload.path,
          content: payload.content,
          language: payload.language,
          isDirty: false,
          cursor: { lineNumber: 1, column: 1 },
          scrollTop: 0,
        },
      ];
    });

    setActiveTabId(id);
    return id;
  }, []);

  const createUntitledTab = useCallback(() => {
    const id = `untitled-${Date.now()}`;
    const untitled = {
      id,
      name: 'untitled.txt',
      path: ['root', id],
      content: '',
      language: 'plaintext',
      isDirty: false,
      cursor: { lineNumber: 1, column: 1 },
      scrollTop: 0,
      isUntitled: true,
    };

    setTabs((prev) => [...prev, untitled]);
    setActiveTabId(id);
    return id;
  }, []);

  const updateTab = useCallback((tabId, updater) => {
    setTabs((prev) => prev.map((tab) => (tab.id === tabId ? { ...tab, ...updater } : tab)));
  }, []);

  const updateContent = useCallback((tabId, content) => {
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === tabId
          ? {
              ...tab,
              content,
              isDirty: true,
            }
          : tab
      )
    );
  }, []);

  const markSaved = useCallback((tabId) => {
    setTabs((prev) => prev.map((tab) => (tab.id === tabId ? { ...tab, isDirty: false } : tab)));
  }, []);

  const closeTab = useCallback((tabId) => {
    setTabs((prev) => {
      const next = prev.filter((tab) => tab.id !== tabId);
      if (activeTabId === tabId) {
        setActiveTabId(next[next.length - 1]?.id || null);
      }
      return next;
    });
  }, [activeTabId]);

  return {
    tabs,
    activeTab,
    activeTabId,
    setActiveTabId,
    openTab,
    createUntitledTab,
    updateTab,
    updateContent,
    markSaved,
    closeTab,
  };
};
