import type { ForecastLoadStatus } from '../features/weather-search/useWeatherSearch.types';
import type { CurrentWeather as CurrentWeatherData } from '../services/weatherApi';
import {
  formatNullableMetric,
  getWeatherConditionMeta,
  joinNonEmpty,
} from '../utils/weatherDisplay';

export interface CurrentWeatherProps {
  cityName: string | null;
  admin1?: string | null | undefined;
  country?: string | null | undefined;
  current: CurrentWeatherData | null | undefined;
  temperatureUnit: string;
  windSpeedUnit: string;
  status?: ForecastLoadStatus;
  error?: string | null;
}

const CurrentHeader = ({
  cityName,
  admin1,
  country,
}: Pick<CurrentWeatherProps, 'cityName' | 'admin1' | 'country'>) => {
  const locationSubline = joinNonEmpty([admin1, country]);

  return (
    <header>
      <h2>{cityName ?? 'Текущая погода'}</h2>
      {locationSubline && <p>{locationSubline}</p>}
    </header>
  );
};

const CurrentHero = ({
  current,
  temperatureUnit,
}: {
  current: CurrentWeatherData;
  temperatureUnit: string;
}) => {
  const condition = getWeatherConditionMeta(current.weatherCode);

  return (
    <div>
      <span>{formatNullableMetric(current.temperature, temperatureUnit)}</span>
      <span>
        <span aria-hidden="true">{condition.icon}</span> {condition.label}
      </span>
    </div>
  );
};

const CurrentMetricsGrid = ({
  current,
  windSpeedUnit,
}: {
  current: CurrentWeatherData;
  windSpeedUnit: string;
}) => (
  <div>
    <span>Ветер: {formatNullableMetric(current.windSpeed, ` ${windSpeedUnit}`)}</span>
    <span>Влажность: {formatNullableMetric(current.humidityPercent, '%')}</span>
    <span>Осадки: {formatNullableMetric(current.precipitationProbabilityPercent, '%')}</span>
    <span>УФ-индекс: {formatNullableMetric(current.uvIndex)}</span>
  </div>
);

export const CurrentWeather = ({
  cityName,
  admin1,
  country,
  current,
  temperatureUnit,
  windSpeedUnit,
  status = 'success',
  error = null,
}: CurrentWeatherProps) => {
  if (status === 'loading') {
    return (
      <section aria-label="Текущая погода">
        <output>Загрузка текущей погоды{cityName ? ` для ${cityName}` : ''}…</output>
      </section>
    );
  }
  if (status === 'error') {
    return (
      <section aria-label="Текущая погода">
        <p role="alert">{error ?? 'Не удалось загрузить текущую погоду.'}</p>
      </section>
    );
  }
  if (!current) return null;

  return (
    <section aria-label="Текущая погода">
      <CurrentHeader cityName={cityName} admin1={admin1} country={country} />
      <CurrentHero current={current} temperatureUnit={temperatureUnit} />
      <CurrentMetricsGrid current={current} windSpeedUnit={windSpeedUnit} />
    </section>
  );
};
