import { useMemo } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { FetchWeatherParams, FetchWeatherResult, WeatherApi } from '../../services/weatherApi';
import type { AddLocationPayload } from './savedLocationsReducer';
import { useSavedLocations } from './useSavedLocations';

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}

const createDeferred = <T>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

const nycPayload: AddLocationPayload = {
  id: 'nyc',
  name: 'New York',
  latitude: 40.7128,
  longitude: -74.006,
  units: 'imperial',
};

const berlinPayload: AddLocationPayload = {
  id: 'berlin',
  name: 'Berlin',
  latitude: 52.52,
  longitude: 13.405,
  units: 'metric',
};

const makeWeatherResult = (temp: number, code: number): FetchWeatherResult => ({
  current: {
    temperature: temp,
    weatherCode: code,
    windSpeed: 18,
    humidityPercent: 72,
    precipitationProbabilityPercent: 40,
    uvIndex: 5,
    fetchedAt: 1797163200,
  },
  daily: [],
  units: { temperatureUnit: '°C', windSpeedUnit: 'km/h', units: 'metric' },
});

const renderHookWithMockApi = (
  fetchWeatherByCoords: (params: FetchWeatherParams) => Promise<FetchWeatherResult>,
  storageKey: string,
) =>
  renderHook(() => {
    const api = useMemo<WeatherApi>(() => ({ searchCity: vi.fn(), fetchWeatherByCoords }), []);
    return useSavedLocations({ storageKey, api });
  });

const runIndependentRefreshTest = async () => {
  const nycDeferred = createDeferred<FetchWeatherResult>();
  const berlinDeferred = createDeferred<FetchWeatherResult>();
  const fetchFn = vi.fn(({ latitude }: FetchWeatherParams) =>
    latitude === nycPayload.latitude ? nycDeferred.promise : berlinDeferred.promise,
  );
  const { result } = renderHookWithMockApi(fetchFn, 'test:saved:independent-refresh');

  act(() => {
    result.current.addLocation(nycPayload);
    result.current.addLocation(berlinPayload);
    result.current.refreshLocation('nyc');
    result.current.refreshLocation('berlin');
  });

  await waitFor(() => expect(fetchFn).toHaveBeenCalledTimes(2));
  act(() => {
    berlinDeferred.resolve(makeWeatherResult(14, 2));
    nycDeferred.resolve(makeWeatherResult(22, 1));
  });

  await waitFor(() => {
    expect(result.current.locations[0]?.status).toBe('success');
    expect(result.current.locations[1]?.status).toBe('success');
  });
  expect(result.current.locations[0]?.weather?.tempC).toBe(22);
  expect(result.current.locations[1]?.weather?.tempC).toBe(14);
};

const runDetailsLoadAndMemoryCacheTest = async () => {
  const storageKey = 'test:saved:details-in-memory';
  const detailsDeferred = createDeferred<FetchWeatherResult>();
  const fetchFn = vi.fn(() => detailsDeferred.promise);
  const { result } = renderHookWithMockApi(fetchFn, storageKey);

  act(() => result.current.addLocation(nycPayload));
  expect(fetchFn).not.toHaveBeenCalled();
  expect(result.current.detailsById.nyc?.status ?? 'idle').toBe('idle');

  act(() => result.current.loadLocationDetails('nyc'));
  await waitFor(() => expect(result.current.detailsById.nyc?.status).toBe('loading'));

  act(() => detailsDeferred.resolve(makeWeatherResult(20, 1)));
  await waitFor(() => expect(result.current.detailsById.nyc?.status).toBe('success'));

  const current = result.current.detailsById.nyc?.data?.current;
  expect(current?.humidityPercent).toBe(72);
  expect(current?.windSpeed).toBe(18);
  expect(current?.precipitationProbabilityPercent).toBe(40);
  expect(current?.uvIndex).toBe(5);

  const rawStored = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as Array<{
    weather?: Record<string, unknown>;
  }>;
  expect(rawStored[0]?.weather).not.toHaveProperty('humidityPercent');
  expect(rawStored[0]?.weather).not.toHaveProperty('uvIndex');
};

describe('useSavedLocations', () => {
  it('refreshes two locations independently without aborting the first', runIndependentRefreshTest);
  it(
    'loads details on demand and keeps them in memory without polluting localStorage',
    runDetailsLoadAndMemoryCacheTest,
  );
});
