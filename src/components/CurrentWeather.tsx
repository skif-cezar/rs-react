import type { ForecastLoadStatus } from '../features/weather-search/useWeatherSearch';
import type { FetchWeatherResult } from '../services/weatherApi';

export interface CurrentWeatherProps {
  cityName: string | null;
  admin1?: string | null;
  country?: string | null;
  current: NonNullable<FetchWeatherResult['current']> | null | undefined;
  temperatureUnit: string;
  windSpeedUnit: string;
  status?: ForecastLoadStatus;
  error?: string | null;
}

interface WeatherConditionMeta {
  icon: string;
  label: string;
}

function getWeatherConditionMeta(weatherCode: number): WeatherConditionMeta {
  if (weatherCode === 0) return { icon: '☀️', label: 'Ясно' };
  if (weatherCode === 1) return { icon: '🌤️', label: 'Преимущественно ясно' };
  if (weatherCode === 2) return { icon: '⛅', label: 'Переменная облачность' };
  if (weatherCode === 3) return { icon: '☁️', label: 'Пасмурно' };
  if (weatherCode === 45 || weatherCode === 48) return { icon: '🌫️', label: 'Туман' };
  if ([51, 53, 55, 56, 57].includes(weatherCode)) return { icon: '🌦️', label: 'Морось' };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) return { icon: '🌧️', label: 'Дождь' };
  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) return { icon: '❄️', label: 'Снег' };
  if (weatherCode >= 95) return { icon: '⛈️', label: 'Гроза' };
  return { icon: '🌡️', label: `Погода (код ${weatherCode})` };
}

function formatNullableMetric(value: number | null | undefined, suffix = ''): string {
  return typeof value === 'number' && !Number.isNaN(value) ? `${value}${suffix}` : '—';
}

function formatLocationSubline(
  admin1: string | null | undefined,
  country: string | null | undefined,
): string | null {
  const parts = [admin1, country].filter((part): part is string =>
    Boolean(part && part.trim().length > 0),
  );
  return parts.length > 0 ? parts.join(', ') : null;
}

const CurrentHeader = ({
  cityName,
  admin1,
  country,
}: {
  cityName: string | null;
  admin1?: string | null;
  country?: string | null;
}) => {
  const locationSubline = formatLocationSubline(admin1, country);

  return (
    <header>
      <h2>{cityName ?? 'Текущая погода'}</h2>
      {locationSubline && <p>{locationSubline}</p>}
    </header>
  );
};

const CurrentMetricsGrid = ({
  current,
  windSpeedUnit,
}: {
  current: NonNullable<FetchWeatherResult['current']>;
  windSpeedUnit: string;
}) => (
  <div>
    <span>Ветер: {formatNullableMetric(current.windSpeed, ` ${windSpeedUnit}`)}</span>
    <span>Влажность: {formatNullableMetric(current.humidityPercent, '%')}</span>
    <span>Осадки: {formatNullableMetric(current.precipitationProbabilityPercent, '%')}</span>
    <span>УФ-индекс: {formatNullableMetric(current.uvIndex)}</span>
  </div>
);

const CurrentHero = ({
  current,
  temperatureUnit,
}: {
  current: NonNullable<FetchWeatherResult['current']>;
  temperatureUnit: string;
}) => {
  const condition =
    typeof current.weatherCode === 'number' ? getWeatherConditionMeta(current.weatherCode) : null;

  return (
    <div>
      <span>{formatNullableMetric(current.temperature, temperatureUnit)}</span>
      {condition && (
        <span>
          <span aria-hidden="true">{condition.icon}</span> {condition.label}
        </span>
      )}
    </div>
  );
};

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
