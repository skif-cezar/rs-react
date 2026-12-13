import type { WeatherSummary } from '../../types/weather';
import type { FetchWeatherResult } from '../../services/weatherApi';

function fahrenheitToCelsius(tempF: number): number {
  return ((tempF - 32) * 5) / 9;
}

/**
 * Переводит ответ прогноза в краткий кэш WeatherSummary с температурой в °C.
 * Вызывается перед dispatch в редьюсер, чтобы API оставался в выбранных единицах,
 * а редьюсер принимал уже нормализованный WeatherSummary.
 */
export function toWeatherSummary(result: FetchWeatherResult): WeatherSummary {
  const isFahrenheit = result.units.temperatureUnit === '°F' || result.units.units === 'imperial';

  const tempC = isFahrenheit
    ? fahrenheitToCelsius(result.current.temperature)
    : result.current.temperature;

  return {
    tempC,
    code: result.current.weatherCode,
    fetchedAt: result.current.fetchedAt,
  };
}
