import {
  type CityCandidate,
  type SearchCityParams,
  type SearchCityResult,
  searchCityRequest,
} from './weatherGeocoding';
import {
  type CurrentWeather,
  type DailyForecastItem,
  type FetchWeatherParams,
  type FetchWeatherResult,
  type TemperatureUnitSymbol,
  type WeatherUnits,
  type WindSpeedUnitSymbol,
  fetchWeatherByCoordsRequest,
} from './weatherForecast';
import { WeatherApiError, type WeatherApiErrorCode } from './weatherHttp';

export type {
  CityCandidate,
  CurrentWeather,
  DailyForecastItem,
  FetchWeatherParams,
  FetchWeatherResult,
  SearchCityParams,
  SearchCityResult,
  TemperatureUnitSymbol,
  WeatherApiErrorCode,
  WeatherUnits,
  WindSpeedUnitSymbol,
};
export { WeatherApiError };

const DEFAULT_TIMEOUT_MS = 10_000;

export interface WeatherApi {
  searchCity(params: SearchCityParams): Promise<SearchCityResult>;
  fetchWeatherByCoords(params: FetchWeatherParams): Promise<FetchWeatherResult>;
}

export interface WeatherApiDependencies {
  fetchFn?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
}

interface ResolvedWeatherApiConfig {
  fetchFn: typeof fetch;
  now: () => number;
  timeoutMs: number;
}

const resolveApiConfig = (deps: WeatherApiDependencies): ResolvedWeatherApiConfig => ({
  fetchFn: deps.fetchFn ?? fetch,
  now: deps.now ?? (() => Date.now()),
  timeoutMs: deps.timeoutMs ?? DEFAULT_TIMEOUT_MS,
});

export const createWeatherApi = (deps: WeatherApiDependencies = {}): WeatherApi => {
  const config = resolveApiConfig(deps);

  return {
    searchCity: (params) => searchCityRequest(params, config),
    fetchWeatherByCoords: (params) => fetchWeatherByCoordsRequest(params, config),
  };
};

export const weatherApi: WeatherApi = createWeatherApi();
