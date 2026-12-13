import type { Units } from '../types/weather';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const DEFAULT_TIMEOUT_MS = 10_000;

export type WeatherApiErrorCode =
  | 'aborted'
  | 'timeout'
  | 'network'
  | 'bad_request'
  | 'rate_limit'
  | 'server_error'
  | 'http_error'
  | 'invalid_response';

export class WeatherApiError extends Error {
  readonly code: WeatherApiErrorCode;
  readonly status?: number;
  readonly cause?: unknown;

  constructor(
    code: WeatherApiErrorCode,
    message: string,
    options?: { status?: number; cause?: unknown },
  ) {
    super(message);
    this.name = 'WeatherApiError';
    this.code = code;
    this.status = options?.status;
    this.cause = options?.cause;
  }
}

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

export interface FetchWeatherParams {
  latitude: number;
  longitude: number;
  units: Units;
  signal?: AbortSignal;
}

export type TemperatureUnitSymbol = '°C' | '°F';
export type WindSpeedUnitSymbol = 'km/h' | 'mph';

export interface WeatherUnits {
  units: Units;
  temperatureUnit: TemperatureUnitSymbol;
  windSpeedUnit: WindSpeedUnitSymbol;
}

export interface CurrentWeather {
  temperature: number;
  weatherCode: number;
  humidityPercent: number | null;
  windSpeed: number;
  precipitationProbabilityPercent: number | null;
  uvIndex: number | null;
  fetchedAt: number;
}

export interface DailyForecastItem {
  date: string;
  weatherCode: number;
  tempMin: number;
  tempMax: number;
}

export interface FetchWeatherResult {
  units: WeatherUnits;
  current: CurrentWeather;
  daily: DailyForecastItem[];
}

export interface WeatherApi {
  searchCity(params: SearchCityParams): Promise<SearchCityResult>;
  fetchWeatherByCoords(params: FetchWeatherParams): Promise<FetchWeatherResult>;
}

export interface WeatherApiDependencies {
  fetchFn?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const isFiniteNumber = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isFinite(value);
};

const toNullableFiniteNumber = (value: unknown): number | null => {
  return isFiniteNumber(value) ? value : null;
};

const isNonEmptyString = (value: unknown): value is string => {
  return typeof value === 'string' && value.trim().length > 0;
};

const resolveUnits = (units: Units): WeatherUnits => {
  if (units === 'imperial') {
    return { units: 'imperial', temperatureUnit: '°F', windSpeedUnit: 'mph' };
  }
  return { units: 'metric', temperatureUnit: '°C', windSpeedUnit: 'km/h' };
};

const classifyHttpStatus = (status: number): WeatherApiErrorCode => {
  if (status === 429) {
    return 'rate_limit';
  }
  if (status >= 400 && status < 500) {
    return 'bad_request';
  }
  if (status >= 500) {
    return 'server_error';
  }
  return 'http_error';
};

const parseErrorReason = async (response: Response): Promise<string | undefined> => {
  try {
    const data: unknown = await response.json();
    if (isRecord(data) && typeof data.reason === 'string' && data.reason.trim().length > 0) {
      return data.reason.trim();
    }
  } catch {
    return undefined;
  }
  return undefined;
};

const throwTransportError = (
  err: unknown,
  externalSignal: AbortSignal | undefined,
  internalSignal: AbortSignal | undefined,
  timedOut: boolean,
): never => {
  if (externalSignal?.aborted) {
    throw new WeatherApiError('aborted', 'Запрос отменён.', { cause: err });
  }
  if (timedOut || internalSignal?.aborted) {
    throw new WeatherApiError('timeout', 'Превышено время ожидания ответа от сервера.', {
      cause: err,
    });
  }
  throw new WeatherApiError('network', 'Ошибка сети при обращении к сервису погоды.', {
    cause: err,
  });
};

const readResponseBodyJson = async (
  response: Response,
  externalSignal: AbortSignal | undefined,
  internalSignal: AbortSignal,
  timedOut: boolean,
): Promise<unknown> => {
  if (externalSignal?.aborted || internalSignal.aborted || timedOut) {
    throwTransportError(
      new DOMException('Aborted', 'AbortError'),
      externalSignal,
      internalSignal,
      timedOut,
    );
  }

  try {
    return await response.json();
  } catch (err: unknown) {
    if (externalSignal?.aborted || internalSignal.aborted || timedOut) {
      throwTransportError(err, externalSignal, internalSignal, timedOut);
    }
    throw new WeatherApiError('invalid_response', 'Некорректный JSON в ответе сервиса погоды.', {
      cause: err,
    });
  }
};

const fetchJson = async (
  url: string,
  fetchFn: typeof fetch,
  signal: AbortSignal | undefined,
  timeoutMs: number,
): Promise<unknown> => {
  if (signal?.aborted) {
    throw new WeatherApiError('aborted', 'Запрос отменён.');
  }

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  const timerId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchFn(url, { signal: controller.signal });

    if (!response.ok) {
      const reason = await parseErrorReason(response);
      const code = classifyHttpStatus(response.status);
      throw new WeatherApiError(
        code,
        reason ?? `Сервис погоды вернул ошибку (HTTP ${response.status}).`,
        { status: response.status },
      );
    }

    return await readResponseBodyJson(response, signal, controller.signal, timedOut);
  } catch (err: unknown) {
    if (err instanceof WeatherApiError) {
      throw err;
    }
    throwTransportError(err, signal, controller.signal, timedOut);
  } finally {
    clearTimeout(timerId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
};

const normalizeCityCandidate = (raw: unknown): CityCandidate | null => {
  if (!isRecord(raw)) {
    return null;
  }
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
  if (typeof country_code === 'string') {
    candidate.countryCode = country_code;
  }
  if (typeof country === 'string') {
    candidate.country = country;
  }
  if (typeof admin1 === 'string') {
    candidate.admin1 = admin1;
  }
  if (typeof timezone === 'string') {
    candidate.timezone = timezone;
  }
  return candidate;
};

const pickCurrentPrecipitationProbability = (
  hourlyRaw: unknown,
  currentTimeRaw: unknown,
): number | null => {
  if (!isRecord(hourlyRaw) || !Array.isArray(hourlyRaw.precipitation_probability)) {
    return null;
  }

  const probs = hourlyRaw.precipitation_probability;
  let targetIndex = 0;

  if (typeof currentTimeRaw === 'string' && Array.isArray(hourlyRaw.time)) {
    const exactIndex = hourlyRaw.time.indexOf(currentTimeRaw);
    if (exactIndex >= 0) {
      targetIndex = exactIndex;
    } else {
      const currentHourPrefix = currentTimeRaw.slice(0, 13);
      const prefixIndex = hourlyRaw.time.findIndex(
        (t) => typeof t === 'string' && t.startsWith(currentHourPrefix),
      );
      if (prefixIndex >= 0) {
        targetIndex = prefixIndex;
      }
    }
  }

  return toNullableFiniteNumber(probs[targetIndex]);
};

const mapCurrentWeather = (payload: Record<string, unknown>, fetchedAt: number): CurrentWeather => {
  const currentRaw = payload.current;
  if (!isRecord(currentRaw)) {
    throw new WeatherApiError('invalid_response', 'В ответе отсутствует блок current.');
  }

  const temperature = currentRaw.temperature_2m;
  const weatherCode = currentRaw.weather_code;
  const windSpeed = currentRaw.wind_speed_10m;

  if (!isFiniteNumber(temperature) || !isFiniteNumber(weatherCode) || !isFiniteNumber(windSpeed)) {
    throw new WeatherApiError(
      'invalid_response',
      'В блоке current отсутствуют обязательные числовые поля.',
    );
  }

  return {
    temperature,
    weatherCode,
    humidityPercent: toNullableFiniteNumber(currentRaw.relative_humidity_2m),
    windSpeed,
    precipitationProbabilityPercent: pickCurrentPrecipitationProbability(
      payload.hourly,
      currentRaw.time,
    ),
    uvIndex: toNullableFiniteNumber(currentRaw.uv_index),
    fetchedAt,
  };
};

const mapDailyForecast = (payload: Record<string, unknown>): DailyForecastItem[] => {
  const dailyRaw = payload.daily;
  if (!isRecord(dailyRaw)) {
    throw new WeatherApiError('invalid_response', 'В ответе отсутствует блок daily.');
  }

  const { time, weather_code, temperature_2m_min, temperature_2m_max } = dailyRaw;
  if (
    !Array.isArray(time) ||
    !Array.isArray(weather_code) ||
    !Array.isArray(temperature_2m_min) ||
    !Array.isArray(temperature_2m_max)
  ) {
    throw new WeatherApiError(
      'invalid_response',
      'В блоке daily отсутствуют ожидаемые массивы прогноза.',
    );
  }

  const count = Math.min(
    time.length,
    weather_code.length,
    temperature_2m_min.length,
    temperature_2m_max.length,
  );
  const items: DailyForecastItem[] = [];

  for (let i = 0; i < count; i += 1) {
    const date = time[i];
    const code = weather_code[i];
    const tempMin = temperature_2m_min[i];
    const tempMax = temperature_2m_max[i];

    if (
      typeof date === 'string' &&
      date.length > 0 &&
      isFiniteNumber(code) &&
      isFiniteNumber(tempMin) &&
      isFiniteNumber(tempMax)
    ) {
      items.push({ date, weatherCode: code, tempMin, tempMax });
    }
  }

  return items;
};

export const createWeatherApi = (deps: WeatherApiDependencies = {}): WeatherApi => {
  const fetchFn = deps.fetchFn ?? fetch;
  const now = deps.now ?? (() => Date.now());
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return {
    async searchCity(params: SearchCityParams): Promise<SearchCityResult> {
      const trimmed = params.query.trim();
      if (!trimmed) {
        return { cities: [] };
      }

      const url = new URL(GEOCODING_URL);
      url.searchParams.set('name', trimmed);
      url.searchParams.set('count', String(params.count ?? 8));
      if (params.language) {
        url.searchParams.set('language', params.language);
      }

      const data = await fetchJson(url.toString(), fetchFn, params.signal, timeoutMs);
      if (!isRecord(data)) {
        throw new WeatherApiError('invalid_response', 'Некорректный ответ геокодера.');
      }

      if (data.results === undefined) {
        return { cities: [] };
      }
      if (!Array.isArray(data.results)) {
        throw new WeatherApiError('invalid_response', 'Поле results в ответе геокодера не массив.');
      }

      const cities: CityCandidate[] = [];
      for (const item of data.results) {
        const normalized = normalizeCityCandidate(item);
        if (normalized) {
          cities.push(normalized);
        }
      }

      return { cities };
    },

    async fetchWeatherByCoords(params: FetchWeatherParams): Promise<FetchWeatherResult> {
      const unitsMeta = resolveUnits(params.units);
      const url = new URL(FORECAST_URL);

      url.searchParams.set('latitude', String(params.latitude));
      url.searchParams.set('longitude', String(params.longitude));
      url.searchParams.set('timezone', 'auto');
      url.searchParams.set(
        'temperature_unit',
        params.units === 'imperial' ? 'fahrenheit' : 'celsius',
      );
      url.searchParams.set('wind_speed_unit', params.units === 'imperial' ? 'mph' : 'kmh');
      url.searchParams.set(
        'current',
        'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,uv_index',
      );
      url.searchParams.set('hourly', 'precipitation_probability');
      url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min');

      const data = await fetchJson(url.toString(), fetchFn, params.signal, timeoutMs);
      if (!isRecord(data)) {
        throw new WeatherApiError('invalid_response', 'Некорректный ответ прогноза погоды.');
      }

      const current = mapCurrentWeather(data, now());
      const daily = mapDailyForecast(data);

      return { units: unitsMeta, current, daily };
    },
  };
};

export const weatherApi: WeatherApi = createWeatherApi();
