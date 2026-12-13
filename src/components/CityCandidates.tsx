import type { WeatherSearchStatus } from '../features/weather-search/useWeatherSearch';
import type { CityCandidate } from '../services/weatherApi';

export interface CityCandidatesProps {
  candidates: CityCandidate[];
  onSelect: (city: CityCandidate) => void | Promise<void>;
  status: WeatherSearchStatus;
  selectedCityId?: number | null;
}

interface CityCandidateItemProps {
  city: CityCandidate;
  onSelect: (city: CityCandidate) => void | Promise<void>;
  isSelected?: boolean;
}

const CityCandidateItem = ({ city, onSelect, isSelected = false }: CityCandidateItemProps) => {
  const regionAndCountry = [city.admin1, city.country]
    .filter((part): part is string => Boolean(part && part.trim().length > 0))
    .join(', ');

  return (
    <li>
      <button type="button" onClick={() => void onSelect(city)} aria-pressed={isSelected}>
        <span>{city.name}</span>
        {regionAndCountry.length > 0 && <span>{regionAndCountry}</span>}
      </button>
    </li>
  );
};

export const CityCandidates = ({
  candidates,
  onSelect,
  status,
  selectedCityId = null,
}: CityCandidatesProps) => {
  if (status === 'idle' || status === 'error') return null;
  if (status === 'loading') return <output>Поиск городов…</output>;
  if (candidates.length === 0) return <p>Подходящих городов не найдено.</p>;

  return (
    <ul aria-label="Результаты поиска городов">
      {candidates.map((city) => (
        <CityCandidateItem
          key={city.id}
          city={city}
          onSelect={onSelect}
          isSelected={city.id === selectedCityId}
        />
      ))}
    </ul>
  );
};
