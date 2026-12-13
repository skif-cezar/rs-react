import { describe, expect, it } from 'vitest';
import type { SavedLocation } from '../../types/weather';
import { cloneSavedLocations, parseSavedLocations } from './savedLocationsParser';

const makeLocation = (id: string, name: string, lat = 50, lon = 10): SavedLocation => {
  return { id, name, latitude: lat, longitude: lon, units: 'metric', status: 'idle' };
};

const fallbackLocations: SavedLocation[] = [
  {
    ...makeLocation('oslo', 'Oslo', 59.9139, 10.7522),
    weather: { tempC: 5, code: 0, fetchedAt: 1700000000000 },
  },
];

describe('parseSavedLocations — valid data and fallback', () => {
  it('parses valid locations without trimming strings', () => {
    const raw = JSON.stringify([
      {
        ...makeLocation('berlin', ' Berlin ', 52.52, 13.405),
        status: 'success',
        weather: { tempC: 12, code: 1, fetchedAt: 1700000000000 },
      },
      {
        ...makeLocation('nyc', 'New York', 40.7128, -74.006),
        units: 'imperial',
        status: 'error',
        error: 'Network timeout',
      },
    ]);
    const result = parseSavedLocations(raw, fallbackLocations);
    expect(result.corruptedRoot).toBe(false);
    expect(result.skippedCount).toBe(0);
    expect(result.value).toHaveLength(2);
    expect(result.value[0]?.name).toBe(' Berlin ');
  });

  it('returns a cloned fallback on invalid JSON without mutating source', () => {
    const original = cloneSavedLocations(fallbackLocations);
    const res = parseSavedLocations('{broken-json', original);
    expect(res.corruptedRoot).toBe(true);
    expect(res.value).toEqual(original);
    expect(res.value[0]).not.toBe(original[0]);
    res.value[0]!.name = 'Mutated';
    expect(original[0]?.name).toBe('Oslo');
  });

  it('returns cloned fallback when root is not an array', () => {
    const res = parseSavedLocations(JSON.stringify({ not: 'array' }), fallbackLocations);
    expect(res.corruptedRoot).toBe(true);
    expect(res.value).toEqual(fallbackLocations);
  });
});

describe('parseSavedLocations — normalization and skips', () => {
  it('skips invalid entries and optional malformed weather/error fields', () => {
    const raw = JSON.stringify([
      null,
      { ...makeLocation('   ', 'Blank ID') },
      { ...makeLocation('bad-lat', 'Bad Lat', 120, 10) },
      { ...makeLocation('bad-units', 'Bad Units'), units: 'kelvin' },
      {
        ...makeLocation('bad-weather', 'Bad Weather'),
        status: 'success',
        weather: { tempC: 'warm', code: 1, fetchedAt: 1700000000000 },
      },
      { ...makeLocation('bad-error', 'Bad Error'), status: 'error', error: 500 },
      makeLocation('valid-city', 'Warsaw', 52.2297, 21.0122),
    ]);
    const result = parseSavedLocations(raw, fallbackLocations);
    expect(result.skippedCount).toBe(6);
    expect(result.value.map((item) => item.id)).toEqual(['valid-city']);
  });

  it('resets loading status back to idle on restore', () => {
    const raw = JSON.stringify([
      { ...makeLocation('tokyo', 'Tokyo', 35.6762, 139.6503), status: 'loading' },
    ]);
    const result = parseSavedLocations(raw, fallbackLocations);
    expect(result.corruptedRoot).toBe(false);
    expect(result.value[0]?.status).toBe('idle');
  });
});
