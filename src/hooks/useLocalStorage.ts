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

type CloneFallback<T> = (items: readonly T[]) => T[];

const createEmptyMeta = (): StorageMeta => ({
  skippedCount: 0,
  corruptedRoot: false,
  storageReadError: false,
  storageWriteError: false,
});

/** Приоритет уведомлений: запись > чтение > повреждение > частичный пропуск. */
const buildStorageNotice = (meta: StorageMeta): StorageNotice | null => {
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

const makeSnapshot = <T>(
  key: string,
  value: T[],
  meta: StorageMeta,
  notice: StorageNotice | null,
): StorageSnapshot<T> => ({ key, value, meta, notice });

/** localStorage может отсутствовать (SSR) или бросать SecurityError при обращении. */
const getStorage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : (window.localStorage ?? null);
  } catch {
    return null;
  }
};

type RawReadResult = { ok: true; raw: string | null } | { ok: false };

const readRawValue = (key: string): RawReadResult => {
  try {
    const storage = getStorage();
    return storage ? { ok: true, raw: storage.getItem(key) } : { ok: false };
  } catch {
    return { ok: false };
  }
};

const writeToStorage = <T>(key: string, value: readonly T[]): boolean => {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

const readFromStorage = <T>(
  key: string,
  fallback: readonly T[],
  parse: ValueParser<T>,
  cloneFallback: CloneFallback<T>,
): StorageSnapshot<T> => {
  const readResult = readRawValue(key);

  if (!readResult.ok) {
    const meta: StorageMeta = { ...createEmptyMeta(), storageReadError: true };
    return makeSnapshot(key, cloneFallback(fallback), meta, buildStorageNotice(meta));
  }
  if (readResult.raw === null) {
    return makeSnapshot(key, cloneFallback(fallback), createEmptyMeta(), null);
  }

  const { value, skippedCount, corruptedRoot } = parse(readResult.raw, fallback);
  const meta: StorageMeta = { ...createEmptyMeta(), skippedCount, corruptedRoot };
  return makeSnapshot(key, value, meta, buildStorageNotice(meta));
};

/** Применяет результат записи: ошибка записи показывается, успешная запись снимает её. */
const commitWrite = <T>(
  prev: StorageSnapshot<T>,
  key: string,
  nextValue: T[],
  wroteOk: boolean,
): StorageSnapshot<T> => {
  const base = prev.key === key ? prev : makeSnapshot(key, nextValue, createEmptyMeta(), null);
  const meta: StorageMeta = { ...base.meta, storageWriteError: !wroteOk };

  let notice = base.notice;
  if (!wroteOk) notice = buildStorageNotice(meta);
  else if (notice?.code === 'write_error') notice = null;

  return { ...base, value: nextValue, meta, notice };
};

export const useLocalStorage = <T>(
  key: string,
  fallback: readonly T[],
  parse: ValueParser<T>,
  cloneFallback: CloneFallback<T> = (items) => [...items],
): UseLocalStorageResult<T> => {
  const latestArgsRef = useRef({ fallback, parse, cloneFallback });
  const [state, setState] = useState<StorageSnapshot<T>>(() =>
    makeSnapshot(key, cloneFallback(fallback), createEmptyMeta(), null),
  );

  // При смене ключа до чтения из хранилища показываем значения по умолчанию.
  const active: StorageSnapshot<T> =
    state.key === key ? state : makeSnapshot(key, cloneFallback(fallback), createEmptyMeta(), null);
  const latestValueRef = useRef<T[]>(active.value);

  useEffect(() => {
    latestArgsRef.current = { fallback, parse, cloneFallback };
  }, [fallback, parse, cloneFallback]);

  useEffect(() => {
    latestValueRef.current = active.value;
  }, [active.value]);

  useEffect(() => {
    const args = latestArgsRef.current;
    setState(readFromStorage(key, args.fallback, args.parse, args.cloneFallback));
  }, [key]);

  const setValue = useCallback(
    (action: SetValueAction<T>) => {
      const nextValue = typeof action === 'function' ? action(latestValueRef.current) : action;
      latestValueRef.current = nextValue;
      const wroteOk = writeToStorage(key, nextValue);
      setState((prev) => commitWrite(prev, key, nextValue, wroteOk));
    },
    [key],
  );

  const clearNotice = useCallback(() => {
    setState((prev) => ({ ...prev, notice: null }));
  }, []);

  return { value: active.value, setValue, meta: active.meta, notice: active.notice, clearNotice };
};
