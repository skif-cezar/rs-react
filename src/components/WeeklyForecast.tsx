import type { ForecastLoadStatus } from '../features/weather-search/useWeatherSearch.types';
import type { DailyForecastItem, FetchWeatherResult } from '../services/weatherApi';
import { formatNullableMetric, getWeatherConditionMeta } from '../utils/weatherDisplay';

type RefreshHandler = () => void | Promise<void>;

export interface WeeklyForecastProps {
  cityName: string | null;
  forecast: FetchWeatherResult | null;
  status: ForecastLoadStatus;
  error?: string | null;
  onRefresh?: RefreshHandler | undefined;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/u;

/** «YYYY-MM-DD» читается как локальная дата, иначе из-за часового пояса день может сдвинуться. */
const parseCalendarDate = (dateStr: string): Date | null => {
  const match = ISO_DATE_PATTERN.exec(dateStr);
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDayLabel = (date: string, index: number): string => {
  const trimmed = date.trim();
  if (trimmed.length === 0) return `День ${index + 1}`;

  const parsed = parseCalendarDate(trimmed);
  return parsed
    ? parsed.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' })
    : date;
};

const DailyForecastRow = ({
  day,
  index,
  temperatureUnit,
}: {
  day: DailyForecastItem;
  index: number;
  temperatureUnit: string;
}) => {
  const condition = getWeatherConditionMeta(day.weatherCode);

  return (
    <li>
      <span>{formatDayLabel(day.date, index)}</span>
      <span>
        <span aria-hidden="true">{condition.icon}</span> {condition.label}
      </span>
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
  onRefresh: RefreshHandler | undefined;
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
  temperatureUnit,
}: {
  days: DailyForecastItem[];
  temperatureUnit: string;
}) => {
  if (days.length === 0) return <p>Недельный прогноз недоступен.</p>;

  return (
    <ul>
      {days.map((day, index) => (
        <DailyForecastRow
          key={day.date}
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
      <DailyForecastList days={forecast.daily} temperatureUnit={forecast.units.temperatureUnit} />
    </section>
  );
};
