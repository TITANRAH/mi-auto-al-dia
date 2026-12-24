import { useCallback, useEffect, useState } from 'react';
import { apiRequest, errorMessage } from './api-client';

type Result<T> = { path: string; data?: T; error?: string };

export function useApiData<T>(path: string) {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    apiRequest<T>(path)
      .then((data) => {
        if (active) setResult({ path, data });
      })
      .catch((error: unknown) => {
        if (active) setResult({ path, error: errorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [path, attempt]);

  const retry = useCallback(() => {
    setResult(null);
    setAttempt((current) => current + 1);
  }, []);

  const current = result?.path === path ? result : null;
  return { data: current?.data, error: current?.error, retry };
}
