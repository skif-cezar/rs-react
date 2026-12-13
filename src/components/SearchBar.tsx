import type { FormEvent } from 'react';
import type { Units } from '../types/weather';

export interface SearchBarProps {
  query: string;
  units: Units;
  onQueryChange: (nextQuery: string) => void;
  onUnitsChange: (nextUnits: Units) => void;
  onSubmit: (query: string) => void | Promise<void>;
  isSubmitting?: boolean;
  onClear?: () => void;
}

interface UnitsToggleProps {
  units: Units;
  onUnitsChange: (nextUnits: Units) => void;
}

const UnitsToggle = ({ units, onUnitsChange }: UnitsToggleProps) => (
  <fieldset aria-label="Единицы измерения">
    <button type="button" aria-pressed={units === 'metric'} onClick={() => onUnitsChange('metric')}>
      °C (metric)
    </button>
    <button
      type="button"
      aria-pressed={units === 'imperial'}
      onClick={() => onUnitsChange('imperial')}
    >
      °F (imperial)
    </button>
  </fieldset>
);

export const SearchBar = ({
  query,
  units,
  onQueryChange,
  onUnitsChange,
  onSubmit,
  isSubmitting = false,
  onClear,
}: SearchBarProps) => {
  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSubmit(query);
  };

  return (
    <search aria-label="Поиск города">
      <form onSubmit={handleFormSubmit}>
        <label htmlFor="city-search-input">Город</label>
        <input
          id="city-search-input"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Например, Берлин или Осло"
          autoComplete="off"
        />
        {onClear && query.length > 0 && (
          <button type="button" onClick={onClear} aria-label="Очистить поиск">
            Очистить
          </button>
        )}
        <UnitsToggle units={units} onUnitsChange={onUnitsChange} />
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Поиск…' : 'Найти'}
        </button>
      </form>
    </search>
  );
};
