import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { MutableRefObject } from 'react';

export function useSyncedRef<T>(value: T): MutableRefObject<T> {
  const ref = useRef<T>(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}

/** Хранит текущий AbortController: replace() отменяет предыдущий запрос и создаёт новый. */
export function useAbortController() {
  const controllerRef = useRef<AbortController | null>(null);
  const replace = useCallback((): AbortController => {
    controllerRef.current?.abort();
    const next = new AbortController();
    controllerRef.current = next;
    return next;
  }, []);
  const clear = useCallback((): void => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);
  const releaseIfCurrent = useCallback((controller: AbortController): void => {
    if (controllerRef.current === controller) controllerRef.current = null;
  }, []);
  return useMemo(() => ({ replace, clear, releaseIfCurrent }), [replace, clear, releaseIfCurrent]);
}
