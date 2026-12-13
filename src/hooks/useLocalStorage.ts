import { useCallback, useEffect, useRef, useState } from 'react';
import type { ParseResult } from '../types/weather';

export type ValueParser<T> = (raw: string, fallback: readonly T[]) => ParseResult<T[]>;

export type SetValueAction<T> = T[] | ((prev: T[]) => T[]);

export type StorageNoticeSeverity = 'warning' | 'error';

export interface StorageNotice {
  code: 'corrupted_root' | 'partial_skip' | 'read_error' | 'write_error';
  severity: StorageNoticeSeverity;
  message: string;
}

export interface StorageMeta {
  skippedCount: number;
  corruptedRoot: boolean;
  storageReadError: boolean;
  storageWriteError: boolean;
}

export interface UseLocalStorageResult<T> {
  value: T[];
  setValue: (action: SetValueAction<T>) => void;
  meta: StorageMeta;
  notice: StorageNotice | null;
  clearNotice: () => void;
}

interface StorageSnapshot<T> {
  key: string;
  value: T[];
  meta: StorageMeta;
  notice: StorageNotice | null;
}

const createEmptyMeta = (): StorageMeta => {
  return {
    skippedCount: 0,
    corruptedRoot: false,
    storageReadError: false,
    storageWriteError: false,
  };
};

export const buildStorageNotice = (meta: StorageMeta): StorageNotice | null => {
  if (meta.storageWriteError) {
    return {
      code: 'write_error',
      severity: 'error',
      message: 'Не удалось сохранить изменения в локальное хранилище.',
    };
  }
  if (meta.storageReadError) {
    return {
      code: 'read_error',
      severity: 'warning',
      message: 'Локальное хранилище недоступно; загружены значения по умолчанию.',
    };
  }
  if (meta.corruptedRoot) {
    return {
      code: 'corrupted_root',
      severity: 'warning',
      message: 'Сохранённые данные повреждены; восстановлены значения по умолчанию.',
    };
  }
  if (meta.skippedCount > 0) {
    return {
      code: 'partial_skip',
      severity: 'warning',
      message: `Пропущено некорректных записей при чтении: ${meta.skippedCount}.`,
    };
  }
  return null;
};

export const makeSnapshot = <T>(
  key: string,
  value: T[],
  meta: StorageMeta,
  notice: StorageNotice | null,
): StorageSnapshot<T> => {
  return { key, value, meta, notice };
};

const readRawValue = (key: string): { ok: true; raw: string | null } | { ok: false } => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false };
    }
    return { ok: true, raw: window.localStorage.getItem(key) };
  } catch {
    return { ok: false };
  }
};

export const readFromStorage = <T>(
  key: string,
  fallback: readonly T[],
  parse: ValueParser<T>,
  cloneFallback: (items: readonly T[]) => T[],
): StorageSnapshot<T> => {
  const meta = createEmptyMeta();
  const readResult = readRawValue(key);

  if (!readResult.ok) {
    const nextMeta: StorageMeta = { ...meta, storageReadError: true };
    return makeSnapshot(key, cloneFallback(fallback), nextMeta, buildStorageNotice(nextMeta));
  }

  if (readResult.raw === null) {
    return makeSnapshot(key, cloneFallback(fallback), meta, null);
  }

  const parsed = parse(readResult.raw, fallback);
  const nextMeta: StorageMeta = {
    ...meta,
    skippedCount: parsed.skippedCount,
    corruptedRoot: parsed.corruptedRoot,
  };
  return makeSnapshot(key, parsed.value, nextMeta, buildStorageNotice(nextMeta));
};

const writeToStorage = <T>(key: string, value: readonly T[]): boolean => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

const applyWriteOutcome = <T>(
  prev: StorageSnapshot<T>,
  key: string,
  nextValue: T[],
  wroteOk: boolean,
): StorageSnapshot<T> => {
  const nextMeta: StorageMeta = { ...prev.meta, storageWriteError: !wroteOk };
  const nextNotice = wroteOk
    ? prev.notice?.code === 'write_error'
      ? null
      : prev.notice
    : buildStorageNotice(nextMeta);

  return { ...prev, key, value: nextValue, meta: nextMeta, notice: nextNotice };
};

export const useLocalStorage = <T>(
  key: string,
  fallback: readonly T[],
  parse: ValueParser<T>,
  cloneFallback: (items: readonly T[]) => T[] = (items) => [...items],
): UseLocalStorageResult<T> => {
  const fallbackRef = useRef<readonly T[]>(fallback);
  const parseRef = useRef<ValueParser<T>>(parse);
  const cloneFallbackRef = useRef<(items: readonly T[]) => T[]>(cloneFallback);

  const [state, setState] = useState<StorageSnapshot<T>>(() =>
    makeSnapshot(key, cloneFallback(fallback), createEmptyMeta(), null),
  );

  const isKeySynced = state.key === key;
  const currentValue = isKeySynced ? state.value : cloneFallback(fallback);
  const currentMeta = isKeySynced ? state.meta : createEmptyMeta();
  const currentNotice = isKeySynced ? state.notice : null;

  const latestValueRef = useRef<T[]>(currentValue);

  useEffect(() => {
    fallbackRef.current = fallback;
    parseRef.current = parse;
    cloneFallbackRef.current = cloneFallback;
  }, [fallback, parse, cloneFallback]);

  useEffect(() => {
    latestValueRef.current = currentValue;
  }, [currentValue]);

  useEffect(() => {
    setState(readFromStorage(key, fallbackRef.current, parseRef.current, cloneFallbackRef.current));
  }, [key]);

  const setValue = useCallback(
    (action: SetValueAction<T>) => {
      const nextValue = typeof action === 'function' ? action(latestValueRef.current) : action;
      latestValueRef.current = nextValue;
      const wroteOk = writeToStorage(key, nextValue);

      setState((prev) => {
        const base =
          prev.key === key ? prev : makeSnapshot(key, nextValue, createEmptyMeta(), null);
        return applyWriteOutcome(base, key, nextValue, wroteOk);
      });
    },
    [key],
  );

  const clearNotice = useCallback(() => {
    setState((prev) => ({ ...prev, notice: null }));
  }, []);

  return {
    value: currentValue,
    setValue,
    meta: currentMeta,
    notice: currentNotice,
    clearNotice,
  };
};
