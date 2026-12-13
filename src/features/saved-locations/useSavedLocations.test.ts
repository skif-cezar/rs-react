import { describe, expect, it } from 'vitest';
import type { SavedLocation, WeatherSummary } from '../../types/weather';
import { savedLocationsReducer } from './savedLocationsReducer';

const initialWeather: WeatherSummary = {
  tempC: 10,
  code: 1,
  fetchedAt: 1765610000000,
};

const nextWeather: WeatherSummary = {
  tempC: 18,
  code: 2,
  fetchedAt: 1765610400000,
};

const makeNyc = (overrides: Partial<SavedLocation> = {}): SavedLocation => ({
  id: 'nyc',
  name: 'New York',
  latitude: 40.7128,
  longitude: -74.006,
  units: 'imperial',
  status: 'idle',
  ...overrides,
});

const makeBerlin = (overrides: Partial<SavedLocation> = {}): SavedLocation => ({
  id: 'berlin',
  name: 'Berlin',
  latitude: 52.52,
  longitude: 13.405,
  units: 'metric',
  status: 'idle',
  ...overrides,
});

const describeAddAndRemove = () => {
  it('adds a new location with idle status', () => {
    const next = savedLocationsReducer([], {
      type: 'location/added',
      payload: {
        id: 'nyc',
        name: 'New York',
        latitude: 40.7128,
        longitude: -74.006,
        units: 'imperial',
      },
    });
    expect(next).toEqual([makeNyc()]);
  });

  it('ignores duplicate location/added when id already exists', () => {
    const existing: SavedLocation[] = [makeNyc()];
    const next = savedLocationsReducer(existing, {
      type: 'location/added',
      payload: {
        id: 'nyc',
        name: 'New York Duplicate',
        latitude: 0,
        longitude: 0,
        units: 'metric',
      },
    });
    expect(next).toEqual(existing);
  });

  it('removes location by id and leaves others intact', () => {
    const state: SavedLocation[] = [makeNyc(), makeBerlin()];
    const next = savedLocationsReducer(state, { type: 'location/removed', payload: { id: 'nyc' } });
    expect(next).toEqual([state[1]]);
  });
};

const describeRefreshLifecycle = () => {
  it('sets loading status and clears previous error while keeping cached weather', () => {
    const berlin = makeBerlin({ status: 'error', error: 'Network error', weather: initialWeather });
    const next = savedLocationsReducer([berlin], {
      type: 'location/refreshStarted',
      payload: { id: 'berlin' },
    });
    const { error: _prevError, ...berlinWithoutError } = berlin;
    expect(next[0]).toEqual({ ...berlinWithoutError, status: 'loading', weather: initialWeather });
    expect(next[0]).not.toHaveProperty('error');
  });

  it('updates weather, sets success status, and clears error on refreshSucceeded', () => {
    const berlin = makeBerlin({ status: 'loading', error: 'Old error', weather: initialWeather });
    const next = savedLocationsReducer([berlin], {
      type: 'location/refreshSucceeded',
      payload: { id: 'berlin', weather: nextWeather },
    });
    const { error: _oldError, ...berlinWithoutError } = berlin;
    expect(next[0]).toEqual({ ...berlinWithoutError, status: 'success', weather: nextWeather });
    expect(next[0]).not.toHaveProperty('error');
  });

  it('sets error status and message on refreshFailed while preserving previous weather', () => {
    const berlin = makeBerlin({ status: 'loading', weather: initialWeather });
    const next = savedLocationsReducer([berlin], {
      type: 'location/refreshFailed',
      payload: { id: 'berlin', error: 'Request failed' },
    });
    expect(next[0]).toEqual({
      ...berlin,
      status: 'error',
      error: 'Request failed',
      weather: initialWeather,
    });
  });
};

describe('savedLocationsReducer', () => {
  describe('adding and removing', describeAddAndRemove);
  describe('refresh lifecycle', describeRefreshLifecycle);
});
