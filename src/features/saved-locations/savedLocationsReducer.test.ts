import { describe, expect, it } from 'vitest';
import type { SavedLocation, WeatherSummary } from '../../types/weather';
import { savedLocationsReducer } from './savedLocationsReducer';

function makeLocation(
  id: string,
  name: string,
  overrides: Partial<SavedLocation> = {},
): SavedLocation {
  return {
    id,
    name,
    latitude: 52.52,
    longitude: 13.405,
    units: 'metric',
    status: 'idle',
    ...overrides,
  };
}

function makeWeather(tempC: number, code: number, fetchedAt: number): WeatherSummary {
  return { tempC, code, fetchedAt };
}

function withoutError(location: SavedLocation): Omit<SavedLocation, 'error'> {
  const { error: _ignoredError, ...rest } = location;
  return rest;
}

describe('savedLocationsReducer — adding locations', () => {
  it('adds a new location with idle status', () => {
    const next = savedLocationsReducer([], {
      type: 'location/added',
      payload: {
        id: 'berlin',
        name: 'Berlin',
        latitude: 52.52,
        longitude: 13.405,
        units: 'metric',
      },
    });

    expect(next).toEqual([
      {
        id: 'berlin',
        name: 'Berlin',
        latitude: 52.52,
        longitude: 13.405,
        units: 'metric',
        status: 'idle',
      },
    ]);
  });

  it('ignores duplicate location/added when id already exists', () => {
    const existing = makeLocation('berlin', 'Berlin', {
      status: 'success',
      weather: makeWeather(10, 1, 1700000000000),
    });

    const next = savedLocationsReducer([existing], {
      type: 'location/added',
      payload: {
        id: 'berlin',
        name: 'Berlin Duplicate',
        latitude: 0,
        longitude: 0,
        units: 'imperial',
      },
    });

    expect(next).toEqual([existing]);
  });
});

describe('savedLocationsReducer — removing locations', () => {
  it('removes location by id and leaves others intact', () => {
    const berlin = makeLocation('berlin', 'Berlin');
    const oslo = makeLocation('oslo', 'Oslo');

    const next = savedLocationsReducer([berlin, oslo], {
      type: 'location/removed',
      payload: { id: 'berlin' },
    });

    expect(next).toEqual([oslo]);
  });
});

describe('savedLocationsReducer — refresh start and failure', () => {
  it('sets loading status and clears previous error while keeping cached weather', () => {
    const prevWeather = makeWeather(6, 2, 1700000000000);
    const berlin = makeLocation('berlin', 'Berlin', {
      status: 'error',
      error: 'Network error',
      weather: prevWeather,
    });
    const oslo = makeLocation('oslo', 'Oslo');

    const next = savedLocationsReducer([berlin, oslo], {
      type: 'location/refreshStarted',
      payload: { id: 'berlin' },
    });

    expect(next[0]).toEqual({ ...withoutError(berlin), status: 'loading', weather: prevWeather });
    expect(next[0]).not.toHaveProperty('error');
    expect(next[1]).toEqual(oslo);
  });

  it('sets error status and message on refreshFailed while preserving previous weather', () => {
    const prevWeather = makeWeather(3, 3, 1700000000000);
    const berlin = makeLocation('berlin', 'Berlin', { status: 'loading', weather: prevWeather });

    const next = savedLocationsReducer([berlin], {
      type: 'location/refreshFailed',
      payload: { id: 'berlin', error: 'Превышено время ожидания ответа от сервера.' },
    });

    expect(next[0]).toEqual({
      ...berlin,
      status: 'error',
      error: 'Превышено время ожидания ответа от сервера.',
      weather: prevWeather,
    });
  });
});

describe('savedLocationsReducer — refresh success', () => {
  it('updates weather, sets success status, and clears error on refreshSucceeded', () => {
    const berlin = makeLocation('berlin', 'Berlin', { status: 'loading', error: 'Old error' });
    const freshWeather = makeWeather(14, 0, 1765610400000);

    const next = savedLocationsReducer([berlin], {
      type: 'location/refreshSucceeded',
      payload: { id: 'berlin', weather: freshWeather },
    });

    expect(next[0]).toEqual({ ...withoutError(berlin), status: 'success', weather: freshWeather });
    expect(next[0]).not.toHaveProperty('error');
    expect(next[0]?.weather).not.toBe(freshWeather);
  });
});
