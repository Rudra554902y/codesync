const envApiUrl = import.meta.env.VITE_API_URL?.trim();

const normalizeUrl = (url) => url.replace(/\/$/, '');

const getInferredBackendUrl = () => {
  if (typeof window === 'undefined') {
    return 'http://localhost:5000';
  }

  const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
  const host = window.location.hostname || 'localhost';
  return `${protocol}//${host}:5000`;
};

export const BACKEND_URL = envApiUrl ? normalizeUrl(envApiUrl) : getInferredBackendUrl();
