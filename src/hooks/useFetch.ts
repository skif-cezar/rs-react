import { useEffect, useState } from 'react';

interface Result<T> {
  url: string | null;
  data: T | null;
  error: string | null;
}

export function useFetch<T>(url: string | null) {
  const [result, setResult] = useState<Result<T>>({
    url: null,
    data: null,
    error: null,
  });

  useEffect(() => {
    if (!url) {
      return;
    }

    const controller = new AbortController();

    const load = async () => {
      try {
        const response = await fetch(url, { signal: controller.signal });

        if (!response.ok) {
          throw new Error(
            response.status === 404 ? 'Nothing found.' : 'Request failed. Reload the page.',
          );
        }

        const data = (await response.json()) as T;

        setResult({ url, data, error: null });
      } catch (error) {
        if (controller.signal.aborted) return;

        const message = error instanceof Error ? error.message : 'Unknown error';

        setResult({ url, data: null, error: message });
      }
    };

    void load();

    return () => controller.abort();
  }, [url]);

  const isLoading = Boolean(url) && result.url !== url;
  const isMatched = Boolean(url) && result.url === url;

  return {
    isLoading,
    data: isMatched ? result.data : null,
    error: isMatched ? result.error : null,
  };
}
