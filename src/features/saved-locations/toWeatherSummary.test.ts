import { describe, expect, it } from 'vitest';
import type { FetchWeatherResult } from '../../services/weatherApi';
import { toWeatherSummary } from './toWeatherSummary';

function makeFetchResult(
  overrides: Partial<{
    units: FetchWeatherResult['units'];
    temperature: number;
    weatherCode: number;
    fetchedAt: number;
  }> = {},
): FetchWeatherResult {
  return {
    units: overrides.units ?? {
      units: 'metric',
      temperatureUnit: '°C',
      windSpeedUnit: 'km/h',
    },
    current: {
      temperature: overrides.temperature ?? 12,
      weatherCode: overrides.weatherCode ?? 2,
      humidityPercent: 65,
      windSpeed: 10,
      precipitationProbabilityPercent: 15,
      uvIndex: 3,
      fetchedAt: overrides.fetchedAt ?? 1765610400000,
    },
    daily: [],
  };
}

describe('toWeatherSummary', () => {
  it('keeps temperature in Celsius when units are metric', () => {
    const result = makeFetchResult({
      temperature: -4.5,
      weatherCode: 71,
      fetchedAt: 1765610400000,
    });

    expect(toWeatherSummary(result)).toEqual({
      tempC: -4.5,
      code: 71,
      fetchedAt: 1765610400000,
    });
  });

  it('converts temperature from Fahrenheit to Celsius when units are imperial', () => {
    const result = makeFetchResult({
      units: {
        units: 'imperial',
        temperatureUnit: '°F',
        windSpeedUnit: 'mph',
      },
      temperature: 68,
      weatherCode: 1,
      fetchedAt: 1765610400000,
    });

    const summary = toWeatherSummary(result);
    expect(summary.code).toBe(1);
    expect(summary.fetchedAt).toBe(1765610400000);
    expect(summary.tempC).toBeCloseTo(20, 6);
  });
});
