import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocalStorage } from './useLocalStorage';
import type { SavedLocation } from '../types/weather';
import {
  cloneSavedLocations,
  parseSavedLocations,
} from '../features/saved-locations/savedLocationsParser';

const KEY_PRIMARY = 'weather-dashboard:saved-locations:primary';
const KEY_SECONDARY = 'weather-dashboard:saved-locations:secondary';

function makeLocation(id: string, name: string, lat = 50, lon = 10): SavedLocation {
  return { id, name, latitude: lat, longitude: lon, units: 'metric', status: 'idle' };
}

const fallbackLocations: SavedLocation[] = [
  {
    ...makeLocation('oslo', 'Oslo', 59.9139, 10.7522),
    weather: { tempC: 5, code: 0, fetchedAt: 1700000000000 },
  },
];

describe('useLocalStorage — reading and keys', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('reads each key once without writing or leaking stale old-key data', () => {
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const secondaryItem = makeLocation('zurich', 'Zurich', 47.3769, 8.5417);
    window.localStorage.setItem(KEY_PRIMARY, JSON.stringify(fallbackLocations));
    window.localStorage.setItem(KEY_SECONDARY, JSON.stringify([secondaryItem]));
    getItemSpy.mockClear();
    setItemSpy.mockClear();

    let currentKey = KEY_PRIMARY;
    const { result, rerender } = renderHook(() =>
      useLocalStorage(currentKey, fallbackLocations, parseSavedLocations, cloneSavedLocations),
    );
    expect(result.current.value).toEqual(fallbackLocations);
    expect(getItemSpy).toHaveBeenCalledTimes(1);

    currentKey = KEY_SECONDARY;
    rerender();
    expect(result.current.value).not.toEqual(fallbackLocations);
    expect(result.current.value).toEqual([secondaryItem]);
    expect(getItemSpy).toHaveBeenCalledTimes(2);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('sets partial_skip notice and clears it via clearNotice', () => {
    window.localStorage.setItem(
      KEY_PRIMARY,
      JSON.stringify([
        { ...makeLocation('berlin', 'Berlin', 52.52, 13.405), status: 'loading' },
        { ...makeLocation('', 'Broken'), latitude: 0, longitude: 0 },
      ]),
    );
    const { result } = renderHook(() =>
      useLocalStorage(KEY_PRIMARY, fallbackLocations, parseSavedLocations, cloneSavedLocations),
    );
    expect(result.current.meta.skippedCount).toBe(1);
    expect(result.current.notice?.code).toBe('partial_skip');

    act(() => result.current.clearNotice());
    expect(result.current.notice).toBeNull();
  });

  it('reports corruptedRoot on invalid JSON', () => {
    window.localStorage.setItem(KEY_PRIMARY, '{invalid-json');
    const { result } = renderHook(() =>
      useLocalStorage(KEY_PRIMARY, fallbackLocations, parseSavedLocations, cloneSavedLocations),
    );
    expect(result.current.value).toEqual(fallbackLocations);
    expect(result.current.meta.corruptedRoot).toBe(true);
    expect(result.current.notice?.code).toBe('corrupted_root');
  });
});

describe('useLocalStorage — writing and errors', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('persists a single setValue update', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const rome = makeLocation('rome', 'Rome', 41.9028, 12.4964);
    const { result } = renderHook(() =>
      useLocalStorage(KEY_PRIMARY, [], parseSavedLocations, cloneSavedLocations),
    );

    act(() => result.current.setValue([rome]));

    expect(result.current.value).toEqual([rome]);
    expect(setItemSpy).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem(KEY_PRIMARY)).toBe(JSON.stringify([rome]));
  });

  it('handles two sequential setValue calls in one act', () => {
    const rome = makeLocation('rome', 'Rome', 41.9028, 12.4964);
    const milan = makeLocation('milan', 'Milan', 45.4642, 9.19);
    const { result } = renderHook(() =>
      useLocalStorage(KEY_PRIMARY, [], parseSavedLocations, cloneSavedLocations),
    );

    act(() => {
      result.current.setValue((prev) => [...prev, rome]);
      result.current.setValue((prev) => [...prev, milan]);
    });

    expect(result.current.value).toEqual([rome, milan]);
    expect(window.localStorage.getItem(KEY_PRIMARY)).toBe(JSON.stringify([rome, milan]));
  });

  it('reports read and write errors when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Access denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Quota exceeded');
    });

    const { result } = renderHook(() =>
      useLocalStorage(KEY_PRIMARY, fallbackLocations, parseSavedLocations, cloneSavedLocations),
    );
    expect(result.current.meta.storageReadError).toBe(true);
    expect(result.current.notice?.code).toBe('read_error');

    act(() => result.current.setValue([]));
    expect(result.current.meta.storageWriteError).toBe(true);
    expect(result.current.notice?.code).toBe('write_error');
  });
});
