import type { SavedLocation } from '../types/weather';

export interface SavedLocationCardProps {
  location: SavedLocation;
  onSelect?: (location: SavedLocation) => void;
  onRefresh: (id: string) => void;
  onRemove: (id: string) => void;
}

const formatPlaceTitle = (location: SavedLocation): string => {
  const parts = [location.name].filter((part): part is string =>
    Boolean(part && part.trim().length > 0),
  );
  return parts.join(', ');
};

const formatTemperatureValue = (tempC: number, units: SavedLocation['units']): number => {
  if (units === 'imperial') {
    return Math.round(((tempC * 9) / 5 + 32) * 10) / 10;
  }
  return tempC;
};

const LocationWeatherSummary = ({
  location,
  tempUnit,
}: {
  location: SavedLocation;
  tempUnit: string;
}) => {
  if (!location.weather) {
    return <span>Нет сохранённых данных о погоде</span>;
  }

  const displayTemp =
    typeof location.weather.tempC === 'number'
      ? formatTemperatureValue(location.weather.tempC, location.units)
      : undefined;

  if (typeof displayTemp !== 'number') {
    return null;
  }

  return (
    <span>
      Температура: {displayTemp}
      {tempUnit}
    </span>
  );
};

const LocationCardFooter = ({
  location,
  isRefreshing,
  onRefresh,
  onRemove,
}: {
  location: SavedLocation;
  isRefreshing: boolean;
  onRefresh: (id: string) => void;
  onRemove: (id: string) => void;
}) => (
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

export function SavedLocationCard({
  location,
  onSelect,
  onRefresh,
  onRemove,
}: SavedLocationCardProps) {
  const isRefreshing = location.status === 'loading';
  const tempUnit = location.units === 'metric' ? '°C' : '°F';

  return (
    <article aria-label={`Сохранённая локация: ${location.name}`}>
      <div>
        {onSelect ? (
          <button type="button" onClick={() => onSelect(location)}>
            <strong>{formatPlaceTitle(location)}</strong>
          </button>
        ) : (
          <strong>{formatPlaceTitle(location)}</strong>
        )}
        <span> ({tempUnit})</span>
      </div>

      <div>
        <LocationWeatherSummary location={location} tempUnit={tempUnit} />
      </div>

      <LocationCardFooter
        location={location}
        isRefreshing={isRefreshing}
        onRefresh={onRefresh}
        onRemove={onRemove}
      />
    </article>
  );
}
