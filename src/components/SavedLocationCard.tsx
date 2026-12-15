import { useId, useState } from 'react';
import type { LocationDetailsState } from '../features/saved-locations/types';
import type { FetchWeatherResult } from '../services/weatherApi';
import type { SavedLocation } from '../types/weather';
import { formatNullableMetric } from '../utils/weatherDisplay';

export interface SavedLocationCardProps {
  location: SavedLocation;
  details?: LocationDetailsState | undefined;
  onLoadDetails?: ((id: string) => void) | undefined;
  onSelect?: ((location: SavedLocation) => void) | undefined;
  onRefresh: (id: string) => void;
  onRemove: (id: string) => void;
}

/** В хранилище температура всегда в °C; для карточки в °F переводим обратно с точностью до 0,1. */
const toDisplayTemperature = (tempC: number, units: SavedLocation['units']): number =>
  units === 'imperial' ? Math.round(((tempC * 9) / 5 + 32) * 10) / 10 : tempC;

const LocationWeatherSummary = ({
  location,
  tempUnit,
}: {
  location: SavedLocation;
  tempUnit: string;
}) => {
  if (!location.weather) return <span>Нет сохранённых данных о погоде</span>;

  const temperature = toDisplayTemperature(location.weather.tempC, location.units);
  return <span>{`Температура: ${temperature}${tempUnit}`}</span>;
};

const LocationDetailsMetrics = ({ data }: { data: FetchWeatherResult }) => {
  const { current, units } = data;

  return (
    <dl>
      <div>
        <dt>Влажность</dt>
        <dd>{formatNullableMetric(current.humidityPercent, '%')}</dd>
      </div>
      <div>
        <dt>Ветер</dt>
        <dd>{formatNullableMetric(current.windSpeed, ` ${units.windSpeedUnit}`)}</dd>
      </div>
      <div>
        <dt>Вероятность осадков</dt>
        <dd>{formatNullableMetric(current.precipitationProbabilityPercent, '%')}</dd>
      </div>
      <div>
        <dt>УФ-индекс</dt>
        <dd>{formatNullableMetric(current.uvIndex)}</dd>
      </div>
    </dl>
  );
};

const LocationDetailsPanel = ({
  panelId,
  details,
}: {
  panelId: string;
  details: LocationDetailsState | undefined;
}) => {
  const status = details?.status;
  const data = details?.data;

  return (
    <div id={panelId}>
      {status === 'loading' && <output>Загрузка показателей...</output>}
      {status === 'error' && (
        <span role="alert">{details?.error ?? 'Ошибка загрузки показателей'}</span>
      )}
      {status !== 'loading' && data && <LocationDetailsMetrics data={data} />}
    </div>
  );
};

const LocationCardHeader = ({
  location,
  tempUnit,
  onSelect,
}: {
  location: SavedLocation;
  tempUnit: string;
  onSelect: ((location: SavedLocation) => void) | undefined;
}) => (
  <div>
    {onSelect ? (
      <button type="button" onClick={() => onSelect(location)}>
        <strong>{location.name}</strong>
      </button>
    ) : (
      <strong>{location.name}</strong>
    )}
    <span> ({tempUnit})</span>
  </div>
);

const LocationCardFooter = ({
  location,
  onRefresh,
  onRemove,
}: Pick<SavedLocationCardProps, 'location' | 'onRefresh' | 'onRemove'>) => {
  const isRefreshing = location.status === 'loading';

  return (
    <>
      <div>
        {isRefreshing && <output>Обновление...</output>}
        {!isRefreshing && location.status === 'error' && (
          <span role="alert">{location.error ?? 'Ошибка обновления'}</span>
        )}
        {!isRefreshing && location.status === 'idle' && location.weather && <span>Актуально</span>}
      </div>

      <div>
        <button type="button" onClick={() => onRefresh(location.id)} disabled={isRefreshing}>
          Обновить
        </button>
        <button type="button" onClick={() => onRemove(location.id)}>
          Удалить
        </button>
      </div>
    </>
  );
};

export function SavedLocationCard({
  location,
  details,
  onLoadDetails,
  onSelect,
  onRefresh,
  onRemove,
}: SavedLocationCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const detailsPanelId = useId();
  const tempUnit = location.units === 'metric' ? '°C' : '°F';

  const handleToggleDetails = () => {
    setIsExpanded(!isExpanded);
    if (!isExpanded) onLoadDetails?.(location.id);
  };

  return (
    <article aria-label={`Сохранённая локация: ${location.name}`}>
      <LocationCardHeader location={location} tempUnit={tempUnit} onSelect={onSelect} />
      <div>
        <LocationWeatherSummary location={location} tempUnit={tempUnit} />
      </div>
      <div>
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={detailsPanelId}
          onClick={handleToggleDetails}
        >
          {isExpanded ? 'Скрыть показатели' : 'Подробнее'}
        </button>
      </div>
      {isExpanded && <LocationDetailsPanel panelId={detailsPanelId} details={details} />}
      <LocationCardFooter location={location} onRefresh={onRefresh} onRemove={onRemove} />
    </article>
  );
}
