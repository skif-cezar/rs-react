import type { ForecastLoadStatus } from '../features/weather-search/useWeatherSearch';
import type { FetchWeatherResult } from '../services/weatherApi';

export interface WeeklyForecastProps {
  cityName: string | null;
  forecast: FetchWeatherResult | null;
  status: ForecastLoadStatus;
  error?: string | null;
  onRefresh?: () => void | Promise<void>;
}

type DailyForecastEntry = FetchWeatherResult['daily'][number];
type CurrentWeatherEntry = NonNullable<FetchWeatherResult['current']>;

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

function formatDayLabel(day: DailyForecastEntry, index: number): string {
  if (typeof day.date === 'string' && day.date.trim().length > 0) {
    const parsed = new Date(day.date);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('ru-RU', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
    }
    return day.date;
  }
  return `День ${index + 1}`;
}

const WeatherConditionBadge = ({ weatherCode }: { weatherCode: number }) => {
  const { icon, label } = getWeatherConditionMeta(weatherCode);

  return (
    <span>
      <span aria-hidden="true">{icon}</span> {label}
    </span>
  );
};

const DailyForecastItem = ({
  day,
  index,
  temperatureUnit,
}: {
  day: DailyForecastEntry;
  index: number;
  temperatureUnit: string;
}) => (
  <li>
    <span>{formatDayLabel(day, index)}</span>
    {typeof day.weatherCode === 'number' && <WeatherConditionBadge weatherCode={day.weatherCode} />}
    <span>
      {formatNullableMetric(day.tempMin, temperatureUnit)} /{' '}
      {formatNullableMetric(day.tempMax, temperatureUnit)}
    </span>
  </li>
);

const ForecastHeader = ({
  cityName,
  windSpeedUnit,
  onRefresh,
}: {
  cityName: string | null;
  windSpeedUnit: string;
  onRefresh?: () => void | Promise<void>;
}) => (
  <header>
    <h2>{cityName ?? 'Прогноз погоды'}</h2>
    <span>Ветер: {windSpeedUnit}</span>
    {onRefresh && (
      <button type="button" onClick={() => void onRefresh()}>
        Обновить
      </button>
    )}
  </header>
);

const CurrentWeatherSummary = ({
  current,
  temperatureUnit,
  windSpeedUnit,
}: {
  current: CurrentWeatherEntry;
  temperatureUnit: string;
  windSpeedUnit: string;
}) => (
  <div>
    <span>Сейчас: {formatNullableMetric(current.temperature, temperatureUnit)}</span>
    {typeof current.weatherCode === 'number' && (
      <WeatherConditionBadge weatherCode={current.weatherCode} />
    )}
    <span>Ветер: {formatNullableMetric(current.windSpeed, ` ${windSpeedUnit}`)}</span>
    <span>Влажность: {formatNullableMetric(current.humidityPercent, '%')}</span>
    <span>Осадки: {formatNullableMetric(current.precipitationProbabilityPercent, '%')}</span>
    <span>УФ-индекс: {formatNullableMetric(current.uvIndex)}</span>
  </div>
);

const DailyForecastList = ({
  days,
  cityName,
  temperatureUnit,
}: {
  days: DailyForecastEntry[];
  cityName: string | null;
  temperatureUnit: string;
}) => {
  if (days.length === 0) return <p>Недельный прогноз недоступен.</p>;

  return (
    <ul>
      {days.map((day, index) => (
        <DailyForecastItem
          key={day.date ?? `${cityName ?? 'day'}-${index}`}
          day={day}
          index={index}
          temperatureUnit={temperatureUnit}
        />
      ))}
    </ul>
  );
};

export const WeeklyForecast = ({
  cityName,
  forecast,
  status,
  error = null,
  onRefresh,
}: WeeklyForecastProps) => {
  if (status === 'loading') {
    return (
      <section aria-label="Недельный прогноз">
        <output>Загрузка прогноза{cityName ? ` для ${cityName}` : ''}…</output>
      </section>
    );
  }
  if (status === 'error') {
    return (
      <section aria-label="Недельный прогноз">
        <p role="alert">{error ?? 'Не удалось загрузить прогноз погоды.'}</p>
        {onRefresh && (
          <button type="button" onClick={() => void onRefresh()}>
            Повторить
          </button>
        )}
      </section>
    );
  }
  if (!forecast) return null;

  const { temperatureUnit, windSpeedUnit } = forecast.units;

  return (
    <section aria-label="Недельный прогноз">
      <ForecastHeader cityName={cityName} windSpeedUnit={windSpeedUnit} onRefresh={onRefresh} />
      {forecast.current && (
        <CurrentWeatherSummary
          current={forecast.current}
          temperatureUnit={temperatureUnit}
          windSpeedUnit={windSpeedUnit}
        />
      )}
      <DailyForecastList
        days={forecast.daily}
        cityName={cityName}
        temperatureUnit={temperatureUnit}
      />
    </section>
  );
};
