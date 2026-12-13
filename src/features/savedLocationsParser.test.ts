import { describe, expect, it } from 'vitest';
import type { SavedLocation } from '../types/weather';
import { parseSavedLocations } from './savedLocationsParser';

const fallbackLocations: SavedLocation[] = [
  {
    id: 'default-city',
    name: 'Default City',
    latitude: 50.0614,
    longitude: 19.9366,
    units: 'metric',
    status: 'idle',
  },
];

describe('parseSavedLocations', () => {
  it('parses a valid list of saved locations and preserves strings without trimming', () => {
    const raw = JSON.stringify([
      {
        id: 'berlin',
        name: ' Berlin ',
        latitude: 52.52,
        longitude: 13.405,
        units: 'metric',
        status: 'success',
        weather: { tempC: 12, code: 1, fetchedAt: 1700000000000 },
      },
      {
        id: 'nyc',
        name: 'New York',
        latitude: 40.7128,
        longitude: -74.006,
        units: 'imperial',
        status: 'error',
        error: 'Network timeout',
      },
    ]);

    const result = parseSavedLocations(raw, fallbackLocations);

    expect(result.corruptedRoot).toBe(false);
    expect(result.skippedCount).toBe(0);
    expect(result.value).toEqual([
      {
        id: 'berlin',
        name: ' Berlin ',
        latitude: 52.52,
        longitude: 13.405,
        units: 'metric',
        status: 'success',
        weather: { tempC: 12, code: 1, fetchedAt: 1700000000000 },
      },
      {
        id: 'nyc',
        name: 'New York',
        latitude: 40.7128,
        longitude: -74.006,
        units: 'imperial',
        status: 'error',
        error: 'Network timeout',
      },
    ]);
  });

  it('returns a cloned fallback on a corrupted root without mutating the original fallback', () => {
    const originalFallback: SavedLocation[] = [
      {
        id: 'fallback-1',
        name: 'Fallback City',
        latitude: 48.8566,
        longitude: 2.3522,
        units: 'metric',
        status: 'success',
        weather: { tempC: 15, code: 0, fetchedAt: 1700000000000 },
      },
    ];

    const invalidJsonResult = parseSavedLocations('{broken-json', originalFallback);
    expect(invalidJsonResult.corruptedRoot).toBe(true);
    expect(invalidJsonResult.skippedCount).toBe(0);
    expect(invalidJsonResult.value).toEqual(originalFallback);
    expect(invalidJsonResult.value[0]).not.toBe(originalFallback[0]);
    expect(invalidJsonResult.value[0]?.weather).not.toBe(originalFallback[0]?.weather);

    invalidJsonResult.value[0]!.name = 'Mutated';
    expect(originalFallback[0]?.name).toBe('Fallback City');

    const nonArrayResult = parseSavedLocations(
      JSON.stringify({ not: 'an-array' }),
      originalFallback,
    );
    expect(nonArrayResult.corruptedRoot).toBe(true);
    expect(nonArrayResult.skippedCount).toBe(0);
    expect(nonArrayResult.value).toEqual(originalFallback);
  });

  it('skips invalid entries including malformed optional weather or error fields', () => {
    const raw = JSON.stringify([
      null,
      {
        id: '   ',
        name: 'Whitespace ID',
        latitude: 50,
        longitude: 10,
        units: 'metric',
        status: 'idle',
      },
      {
        id: 'bad-lat',
        name: 'Bad Lat',
        latitude: 120,
        longitude: 10,
        units: 'metric',
        status: 'idle',
      },
      {
        id: 'bad-units',
        name: 'Bad Units',
        latitude: 50,
        longitude: 10,
        units: 'kelvin',
        status: 'idle',
      },
      {
        id: 'bad-weather',
        name: 'Bad Weather',
        latitude: 50,
        longitude: 10,
        units: 'metric',
        status: 'success',
        weather: { tempC: 'warm', code: 1, fetchedAt: 1700000000000 },
      },
      {
        id: 'bad-error',
        name: 'Bad Error',
        latitude: 50,
        longitude: 10,
        units: 'metric',
        status: 'error',
        error: 500,
      },
      {
        id: 'valid-city',
        name: 'Warsaw',
        latitude: 52.2297,
        longitude: 21.0122,
        units: 'metric',
        status: 'idle',
      },
    ]);

    const result = parseSavedLocations(raw, fallbackLocations);

    expect(result.corruptedRoot).toBe(false);
    expect(result.skippedCount).toBe(6);
    expect(result.value).toHaveLength(1);
    expect(result.value[0]?.id).toBe('valid-city');
  });

  it('resets loading status back to idle on restore', () => {
    const raw = JSON.stringify([
      {
        id: 'loading-city',
        name: 'Tokyo',
        latitude: 35.6762,
        longitude: 139.6503,
        units: 'metric',
        status: 'loading',
      },
    ]);

    const result = parseSavedLocations(raw, fallbackLocations);

    expect(result.corruptedRoot).toBe(false);
    expect(result.skippedCount).toBe(0);
    expect(result.value).toHaveLength(1);
    expect(result.value[0]?.status).toBe('idle');
  });
});
