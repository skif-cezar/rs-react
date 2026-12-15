import { isFiniteNumber, isNonEmptyString, isRecord } from '../utils/guards';
import { fetchJson, WeatherApiError, type HttpConfig } from './weatherHttp';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const DEFAULT_RESULTS_COUNT = 8;

export interface SearchCityParams {
  query: string;
  count?: number;
  language?: string;
  signal?: AbortSignal;
}

export interface CityCandidate {
  id: number;
  name: string;
  countryCode?: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface SearchCityResult {
  cities: CityCandidate[];
}

const normalizeCityCandidate = (raw: unknown): CityCandidate | null => {
  if (!isRecord(raw)) return null;
  const { id, name, latitude, longitude, country_code, country, admin1, timezone } = raw;
  if (
    !isFiniteNumber(id) ||
    !isNonEmptyString(name) ||
    !isFiniteNumber(latitude) ||
    !isFiniteNumber(longitude)
  ) {
    return null;
  }

  const candidate: CityCandidate = { id, name, latitude, longitude };
  if (typeof country_code === 'string') candidate.countryCode = country_code;
  if (typeof country === 'string') candidate.country = country;
  if (typeof admin1 === 'string') candidate.admin1 = admin1;
  if (typeof timezone === 'string') candidate.timezone = timezone;
  return candidate;
};

const parseCitySearchResponse = (data: unknown): SearchCityResult => {
  if (!isRecord(data)) {
    throw new WeatherApiError('invalid_response', 'Некорректный ответ геокодера.');
  }
  if (data.results === undefined) return { cities: [] };
  if (!Array.isArray(data.results)) {
    throw new WeatherApiError('invalid_response', 'Поле results в ответе геокодера не массив.');
  }

  return {
    cities: data.results.flatMap((item: unknown) => {
      const city = normalizeCityCandidate(item);
      return city ? [city] : [];
    }),
  };
};

const buildCitySearchUrl = (params: SearchCityParams, trimmedQuery: string): URL => {
  const url = new URL(GEOCODING_URL);
  url.searchParams.set('name', trimmedQuery);
  url.searchParams.set('count', String(params.count ?? DEFAULT_RESULTS_COUNT));
  if (params.language) url.searchParams.set('language', params.language);
  return url;
};

export const searchCityRequest = async (
  params: SearchCityParams,
  config: HttpConfig,
): Promise<SearchCityResult> => {
  const trimmed = params.query.trim();
  if (!trimmed) return { cities: [] };

  const url = buildCitySearchUrl(params, trimmed);
  return parseCitySearchResponse(await fetchJson(url.toString(), config, params.signal));
};
