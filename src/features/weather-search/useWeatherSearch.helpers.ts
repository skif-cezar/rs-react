import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { WeatherApiError } from '../../services/weatherApi';

export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof WeatherApiError) return err.message;
  if (err instanceof Error && err.message.trim().length > 0) return err.message;
  return fallback;
}

export function isAbortError(err: unknown, signal: AbortSignal): boolean {
  return signal.aborted || (err instanceof WeatherApiError && err.code === 'aborted');
}

export function useSyncedRef<T>(value: T): MutableRefObject<T> {
  const ref = useRef<T>(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}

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
