import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../../../utils/api';

const normalizeTree = (node, parentPath = []) => {
  const path = [...parentPath, node.id];
  const normalized = {
    id: node.id,
    name: node.name,
    type: node.type,
    path,
    children: [],
  };

  if (node.type === 'folder') {
    normalized.children = (node.children || []).map((child) => normalizeTree(child, path));
  }

  return normalized;
};

const flattenFiles = (node, acc = []) => {
  if (node.type === 'file') {
    acc.push(node.name);
    return acc;
  }

  (node.children || []).forEach((child) => flattenFiles(child, acc));
  return acc;
};

export const useFileTree = (projectId) => {
  const [tree, setTree] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadTree = useCallback(async () => {
    if (!projectId) return;
    setIsLoading(true);
    try {
      const response = await apiClient.get(`/api/filesystem/${projectId}`);
      const source = response?.data?.data;
      setTree(source ? normalizeTree(source) : null);
    } catch (error) {
      toast.error('Failed to load file tree');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  const getFileContent = useCallback(async (path) => {
    const response = await apiClient.get(`/api/filesystem/${projectId}/file`, {
      params: { path: JSON.stringify(path) },
    });

    return response?.data?.data?.content || '';
  }, [projectId]);

  const saveFileContent = useCallback(async (path, content) => {
    await apiClient.put(`/api/filesystem/${projectId}/file`, { path, content });
  }, [projectId]);

  const createNode = useCallback(async ({ name, type, parentPath }) => {
    await apiClient.post(`/api/filesystem/${projectId}/create`, {
      name,
      type,
      parentPath,
      content: type === 'file' ? '' : undefined,
    });
    await loadTree();
  }, [loadTree, projectId]);

  const renameNode = useCallback(async ({ path, newName }) => {
    await apiClient.put(`/api/filesystem/${projectId}/rename`, {
      path,
      newName,
    });
    await loadTree();
  }, [loadTree, projectId]);

  const deleteNode = useCallback(async (path) => {
    await apiClient.delete(`/api/filesystem/${projectId}/delete`, {
      data: { path },
    });
    await loadTree();
  }, [loadTree, projectId]);

  const allFiles = useMemo(() => {
    if (!tree) return [];
    return flattenFiles(tree);
  }, [tree]);

  return {
    tree,
    isLoading,
    loadTree,
    allFiles,
    getFileContent,
    saveFileContent,
    createNode,
    renameNode,
    deleteNode,
  };
};
