import type { WeatherSearchStatus } from '../features/weather-search/useWeatherSearch.types';
import type { CityCandidate } from '../services/weatherApi';
import { joinNonEmpty } from '../utils/weatherDisplay';

type SelectHandler = (city: CityCandidate) => void | Promise<void>;

export interface CityCandidatesProps {
  candidates: CityCandidate[];
  onSelect: SelectHandler;
  status: WeatherSearchStatus;
  selectedCityId?: number | null | undefined;
}

interface CityCandidateItemProps {
  city: CityCandidate;
  onSelect: SelectHandler;
  isSelected: boolean;
}

const CityCandidateItem = ({ city, onSelect, isSelected }: CityCandidateItemProps) => {
  const regionAndCountry = joinNonEmpty([city.admin1, city.country]);

  return (
    <li>
      <button type="button" onClick={() => void onSelect(city)} aria-pressed={isSelected}>
        <span>{city.name}</span>
        {regionAndCountry && <span>{regionAndCountry}</span>}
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
