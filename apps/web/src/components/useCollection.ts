import { useCallback, useEffect, useState } from 'react';
import { api } from '../features/auth/api';
export function useCollection<T>(path: string) {
  const [revision, setRevision] = useState(0),
    [selectedId, setSelectedId] = useState<string | null>(null);
  const [result, setResult] = useState<{
    path: string;
    revision: number;
    rows: T[];
    error: string;
  }>({ path: '', revision: -1, rows: [], error: '' });
  const [override, setOverride] = useState({ path: '', message: '' });
  useEffect(() => {
    let active = true;
    void api<T[]>(path)
      .then((rows) => {
        if (active) setResult({ path, revision, rows, error: '' });
      })
      .catch((error: unknown) => {
        if (active)
          setResult({
            path,
            revision,
            rows: [],
            error: error instanceof Error ? error.message : 'The request could not be completed.',
          });
      });
    return () => {
      active = false;
    };
  }, [path, revision]);
  const reload = useCallback(() => {
    setSelectedId(null);
    setOverride({ path: '', message: '' });
    setRevision((value) => value + 1);
  }, []);
  const loading = result.path !== path || result.revision !== revision;
  return {
    rows: result.path === path ? result.rows : [],
    error:
      override.path === path && override.message
        ? override.message
        : result.path === path
          ? result.error
          : '',
    setError: (message: string) => setOverride({ path, message }),
    loading,
    selectedId: loading ? null : selectedId,
    setSelectedId,
    reload,
  };
}
