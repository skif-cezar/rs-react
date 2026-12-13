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

function parseCalendarDate(dateStr: string): Date | null {
  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(dateStr.trim());
  if (isoDateOnly) {
    const year = Number(isoDateOnly[1]);
    const month = Number(isoDateOnly[2]) - 1;
    const day = Number(isoDateOnly[3]);
    return new Date(year, month, day);
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDayLabel(day: DailyForecastEntry, index: number): string {
  if (typeof day.date === 'string' && day.date.trim().length > 0) {
    const parsed = parseCalendarDate(day.date);
    if (parsed) {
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

const DailyForecastItem = ({
  day,
  index,
  temperatureUnit,
}: {
  day: DailyForecastEntry;
  index: number;
  temperatureUnit: string;
}) => {
  const condition =
    typeof day.weatherCode === 'number' ? getWeatherConditionMeta(day.weatherCode) : null;

  return (
    <li>
      <span>{formatDayLabel(day, index)}</span>
      {condition && (
        <span>
          <span aria-hidden="true">{condition.icon}</span> {condition.label}
        </span>
      )}
      <span>
        {formatNullableMetric(day.tempMin, temperatureUnit)} /{' '}
        {formatNullableMetric(day.tempMax, temperatureUnit)}
      </span>
    </li>
  );
};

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
    <h2>{cityName ?? 'Прогноз на неделю'}</h2>
    <span>Ветер: {windSpeedUnit}</span>
    {onRefresh && (
      <button type="button" onClick={() => void onRefresh()}>
        Обновить
      </button>
    )}
  </header>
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

  return (
    <section aria-label="Недельный прогноз">
      <ForecastHeader
        cityName={cityName}
        windSpeedUnit={forecast.units.windSpeedUnit}
        onRefresh={onRefresh}
      />
      <DailyForecastList
        days={forecast.daily}
        cityName={cityName}
        temperatureUnit={forecast.units.temperatureUnit}
      />
    </section>
  );
};
