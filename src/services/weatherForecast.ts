import type { Units } from '../types/weather';
import {
  fetchJson,
  isFiniteNumber,
  isRecord,
  toNullableFiniteNumber,
  WeatherApiError,
} from './weatherHttp';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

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

export interface ForecastRequestConfig {
  fetchFn: typeof fetch;
  now: () => number;
  timeoutMs: number;
}

const resolveUnits = (units: Units): WeatherUnits =>
  units === 'imperial'
    ? { units: 'imperial', temperatureUnit: '°F', windSpeedUnit: 'mph' }
    : { units: 'metric', temperatureUnit: '°C', windSpeedUnit: 'km/h' };

const pickCurrentPrecipitationProbability = (
  hourlyRaw: unknown,
  currentTimeRaw: unknown,
): number | null => {
  if (!isRecord(hourlyRaw) || !Array.isArray(hourlyRaw.precipitation_probability)) return null;

  const probs = hourlyRaw.precipitation_probability;
  let targetIndex = 0;

  if (typeof currentTimeRaw === 'string' && Array.isArray(hourlyRaw.time)) {
    const exactIndex = hourlyRaw.time.indexOf(currentTimeRaw);
    if (exactIndex >= 0) {
      targetIndex = exactIndex;
    } else {
      const prefixIndex = hourlyRaw.time.findIndex(
        (t) => typeof t === 'string' && t.startsWith(currentTimeRaw.slice(0, 13)),
      );
      if (prefixIndex >= 0) targetIndex = prefixIndex;
    }
  }

  return toNullableFiniteNumber(probs[targetIndex]);
};

const mapCurrentWeather = (payload: Record<string, unknown>, fetchedAt: number): CurrentWeather => {
  const currentRaw = payload.current;
  if (!isRecord(currentRaw)) {
    throw new WeatherApiError('invalid_response', 'В ответе отсутствует блок current.');
  }

  const {
    temperature_2m: temperature,
    weather_code: weatherCode,
    wind_speed_10m: windSpeed,
  } = currentRaw;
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

const buildForecastUrl = (params: FetchWeatherParams): URL => {
  const isImperial = params.units === 'imperial';
  const url = new URL(FORECAST_URL);

  url.searchParams.set('latitude', String(params.latitude));
  url.searchParams.set('longitude', String(params.longitude));
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('temperature_unit', isImperial ? 'fahrenheit' : 'celsius');
  url.searchParams.set('wind_speed_unit', isImperial ? 'mph' : 'kmh');
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,uv_index',
  );
  url.searchParams.set('hourly', 'precipitation_probability');
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min');
  return url;
};

export const fetchWeatherByCoordsRequest = async (
  params: FetchWeatherParams,
  config: ForecastRequestConfig,
): Promise<FetchWeatherResult> => {
  const unitsMeta = resolveUnits(params.units);
  const url = buildForecastUrl(params);
  const data = await fetchJson(url.toString(), config.fetchFn, params.signal, config.timeoutMs);

  if (!isRecord(data)) {
    throw new WeatherApiError('invalid_response', 'Некорректный ответ прогноза погоды.');
  }

  return {
    units: unitsMeta,
    current: mapCurrentWeather(data, config.now()),
    daily: mapDailyForecast(data),
  };
};
