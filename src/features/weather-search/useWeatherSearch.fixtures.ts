import { vi } from 'vitest';
import type {
  CityCandidate,
  FetchWeatherResult,
  SearchCityResult,
  WeatherApi,
} from '../../services/weatherApi';
import type { Units } from '../../types/weather';

export const BERLIN: CityCandidate = {
  id: 2950159,
  name: 'Berlin',
  country: 'Germany',
  admin1: 'Land Berlin',
  latitude: 52.52437,
  longitude: 13.41053,
  timezone: 'Europe/Berlin',
};

export const OSLO: CityCandidate = {
  id: 3143244,
  name: 'Oslo',
  country: 'Norway',
  admin1: 'Oslo',
  latitude: 59.91273,
  longitude: 10.74609,
  timezone: 'Europe/Oslo',
};

export function makeSearchResult(cities: CityCandidate[]): SearchCityResult {
  return { cities };
}

export function makeForecast(units: Units, temp: number): FetchWeatherResult {
  return {
    units:
      units === 'metric'
        ? { units: 'metric', temperatureUnit: '°C', windSpeedUnit: 'km/h' }
        : { units: 'imperial', temperatureUnit: '°F', windSpeedUnit: 'mph' },
    current: {
      temperature: temp,
      weatherCode: 1,
      humidityPercent: 60,
      windSpeed: 10,
      precipitationProbabilityPercent: 15,
      uvIndex: 2,
      fetchedAt: 1765610400000,
    },
    daily: [],
  };
}

export function createApi(overrides: Partial<WeatherApi> = {}): WeatherApi {
  return {
    searchCity: vi.fn(),
    fetchWeatherByCoords: vi.fn(),
    ...overrides,
  };
}

export function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}
