import type { WeatherSummary } from '../../types/weather';
import type { FetchWeatherResult } from '../../services/weatherApi';

const fahrenheitToCelsius = (tempF: number): number => ((tempF - 32) * 5) / 9;

/**
 * Переводит ответ прогноза в краткий кэш WeatherSummary с температурой в °C.
 * Вызывается перед dispatch в редьюсер, чтобы API оставался в выбранных единицах,
 * а редьюсер принимал уже нормализованный WeatherSummary.
 */
export function toWeatherSummary({ units, current }: FetchWeatherResult): WeatherSummary {
  const isFahrenheit = units.temperatureUnit === '°F' || units.units === 'imperial';

  return {
    tempC: isFahrenheit ? fahrenheitToCelsius(current.temperature) : current.temperature,
    code: current.weatherCode,
    fetchedAt: current.fetchedAt,
  };
}
