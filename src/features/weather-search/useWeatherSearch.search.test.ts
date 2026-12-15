import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CityCandidate, WeatherApi } from '../../services/weatherApi';
import { useCitySearch } from './useWeatherSearch.city';

function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeCity(id: number, name: string): CityCandidate {
  return {
    id,
    name,
    latitude: 52.52,
    longitude: 13.4,
    country: 'Germany',
    admin1: 'Berlin',
  };
}

describe('useCitySearch — effect execution', () => {
  it('triggers geocoding in effect and resolves candidates via waitFor', async () => {
    const deferred = createDeferred<{ cities: CityCandidate[] }>();
    const api: WeatherApi = {
      searchCity: vi.fn().mockReturnValue(deferred.promise),
      fetchWeatherByCoords: vi.fn(),
    };

    const { result } = renderHook(() => useCitySearch(api, 2));

    act(() => result.current.setQuery('  Berlin  '));
    expect(api.searchCity).not.toHaveBeenCalled();

    act(() => result.current.searchCities());
    await waitFor(() => expect(result.current.searchStatus).toBe('loading'));
    expect(api.searchCity).toHaveBeenCalledTimes(1);

    const berlin = makeCity(1, 'Berlin');
    await act(async () => {
      deferred.resolve({ cities: [berlin] });
      await deferred.promise;
    });

    await waitFor(() => {
      expect(result.current.searchStatus).toBe('success');
      expect(result.current.candidates).toEqual([berlin]);
      expect(result.current.searchError).toBeNull();
    });
  });
});

describe('useCitySearch — repeated search', () => {
  it('re-runs search for the same query when searchCities is called again', async () => {
    const firstDeferred = createDeferred<{ cities: CityCandidate[] }>();
    const secondDeferred = createDeferred<{ cities: CityCandidate[] }>();
    const api: WeatherApi = {
      searchCity: vi
        .fn()
        .mockReturnValueOnce(firstDeferred.promise)
        .mockReturnValueOnce(secondDeferred.promise),
      fetchWeatherByCoords: vi.fn(),
    };

    const { result } = renderHook(() => useCitySearch(api, 2));

    act(() => result.current.searchCities('Paris'));
    await waitFor(() => expect(api.searchCity).toHaveBeenCalledTimes(1));

    act(() => result.current.searchCities('Paris'));
    await waitFor(() => expect(api.searchCity).toHaveBeenCalledTimes(2));

    const paris = makeCity(2, 'Paris');
    await act(async () => {
      secondDeferred.resolve({ cities: [paris] });
      await secondDeferred.promise;
    });

    await waitFor(() => {
      expect(result.current.searchStatus).toBe('success');
      expect(result.current.candidates).toEqual([paris]);
    });
  });
});

describe('useCitySearch — request cancellation', () => {
  it('aborts previous request on cleanup and ignores stale responses', async () => {
    const firstDeferred = createDeferred<{ cities: CityCandidate[] }>();
    const secondDeferred = createDeferred<{ cities: CityCandidate[] }>();
    const signals: AbortSignal[] = [];

    const api: WeatherApi = {
      searchCity: vi.fn(({ signal }: { query: string; signal?: AbortSignal }) => {
        if (signal) signals.push(signal);
        return signals.length === 1 ? firstDeferred.promise : secondDeferred.promise;
      }),
      fetchWeatherByCoords: vi.fn(),
    };

    const { result } = renderHook(() => useCitySearch(api, 2));

    act(() => result.current.searchCities('Rome'));
    await waitFor(() => expect(signals).toHaveLength(1));

    act(() => result.current.searchCities('Madrid'));
    await waitFor(() => {
      expect(signals).toHaveLength(2);
      expect(signals[0]?.aborted).toBe(true);
    });

    const madrid = makeCity(3, 'Madrid');
    await act(async () => {
      secondDeferred.resolve({ cities: [madrid] });
      await secondDeferred.promise;
      firstDeferred.resolve({ cities: [makeCity(4, 'Old Rome')] });
      await firstDeferred.promise;
    });

    await waitFor(() => {
      expect(result.current.searchStatus).toBe('success');
      expect(result.current.candidates).toEqual([madrid]);
    });
  });
});

describe('useCitySearch — errors and short queries', () => {
  it('sets error state when searchCity fails and resets to idle for short queries', async () => {
    const api: WeatherApi = {
      searchCity: vi.fn().mockRejectedValue(new Error('Network down')),
      fetchWeatherByCoords: vi.fn(),
    };

    const { result } = renderHook(() => useCitySearch(api, 2));

    act(() => result.current.searchCities('Oslo'));
    await waitFor(() => {
      expect(result.current.searchStatus).toBe('error');
      expect(result.current.searchError).toBe('Network down');
    });

    act(() => result.current.searchCities('O'));
    await waitFor(() => {
      expect(result.current.searchStatus).toBe('idle');
      expect(result.current.searchError).toBeNull();
      expect(result.current.candidates).toEqual([]);
    });
  });
});
