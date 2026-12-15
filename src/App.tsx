import { useState } from 'react';
import { CityCandidates } from './components/CityCandidates';
import { CurrentWeather } from './components/CurrentWeather';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SavedLocations } from './components/SavedLocations';
import { SearchBar } from './components/SearchBar';
import { WeeklyForecast } from './components/WeeklyForecast';
import { toWeatherSummary } from './features/saved-locations/toWeatherSummary';
import { useSavedLocations } from './features/saved-locations/useSavedLocations';
import { useWeatherSearch } from './features/weather-search/useWeatherSearch';
import type { UseWeatherSearchResult } from './features/weather-search/useWeatherSearch.types';
import type { SavedLocation, Units } from './types/weather';

type WeatherState = UseWeatherSearchResult;
type SavedLocationsState = ReturnType<typeof useSavedLocations>;

const DEFAULT_TEMPERATURE_UNITS = { metric: '°C', imperial: '°F' } as const;
const DEFAULT_WIND_UNITS = { metric: 'km/h', imperial: 'mph' } as const;

/** Отладочный компонент: бросает ошибку при рендере, чтобы проверить ErrorBoundary. */
const ForecastRenderError = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) throw new Error('Тестовая ошибка рендеринга прогноза');
  return null;
};

const ForecastSections = ({ weather, units }: { weather: WeatherState; units: Units }) => {
  const { selectedCity, forecast, forecastStatus, forecastError, refreshForecast } = weather;
  const cityName = selectedCity?.name ?? null;

  return (
    <>
      <CurrentWeather
        cityName={cityName}
        admin1={selectedCity?.admin1}
        country={selectedCity?.country}
        current={forecast?.current}
        temperatureUnit={forecast?.units.temperatureUnit ?? DEFAULT_TEMPERATURE_UNITS[units]}
        windSpeedUnit={forecast?.units.windSpeedUnit ?? DEFAULT_WIND_UNITS[units]}
        status={forecastStatus}
        error={forecastError}
      />
      <WeeklyForecast
        cityName={cityName}
        forecast={forecast}
        status={forecastStatus}
        error={forecastError}
        onRefresh={refreshForecast}
      />
    </>
  );
};

interface WeatherSearchSectionProps {
  units: Units;
  onUnitsChange: (units: Units) => void;
  weather: WeatherState;
  isCurrentCitySaved: boolean;
  onSaveCity: () => void;
}

const WeatherSearchSection = ({
  units,
  onUnitsChange,
  weather,
  isCurrentCitySaved,
  onSaveCity,
}: WeatherSearchSectionProps) => (
  <>
    <SearchBar
      query={weather.query}
      units={units}
      onQueryChange={weather.setQuery}
      onUnitsChange={onUnitsChange}
      onSubmit={weather.searchCities}
      isSubmitting={weather.searchStatus === 'loading'}
      onClear={weather.clearSearch}
    />
    {weather.searchStatus === 'error' && weather.searchError && (
      <p role="alert">{weather.searchError}</p>
    )}
    <CityCandidates
      candidates={weather.candidates}
      onSelect={weather.selectCity}
      status={weather.searchStatus}
      selectedCityId={weather.selectedCity?.id}
    />
    {weather.selectedCity && (
      <div>
        <button type="button" onClick={onSaveCity} disabled={isCurrentCitySaved}>
          {isCurrentCitySaved ? 'Город сохранён' : 'Сохранить город'}
        </button>
      </div>
    )}
  </>
);

interface SavedLocationsSectionProps {
  saved: SavedLocationsState;
  onSelect: (location: SavedLocation) => void;
}

const SavedLocationsSection = ({ saved, onSelect }: SavedLocationsSectionProps) => (
  <ErrorBoundary fallbackTitle="Не удалось отобразить сохранённые локации">
    <SavedLocations
      locations={saved.locations}
      detailsById={saved.detailsById}
      notice={saved.notice}
      onClearNotice={saved.clearNotice}
      onLoadDetails={saved.loadLocationDetails}
      onSelect={onSelect}
      onRefresh={saved.refreshLocation}
      onRemove={saved.removeLocation}
    />
  </ErrorBoundary>
);

interface CityActionsParams {
  weather: WeatherState;
  saved: SavedLocationsState;
  units: Units;
  onUnitsChange: (units: Units) => void;
}

/** Сохранение выбранного города и переход к уже сохранённой локации. */
const useCityActions = ({ weather, saved, units, onUnitsChange }: CityActionsParams) => {
  const { selectedCity, forecast } = weather;
  const isCurrentCitySaved =
    selectedCity !== null && saved.locations.some((loc) => loc.id === String(selectedCity.id));

  const saveSelectedCity = () => {
    if (!selectedCity) return;
    saved.addLocation({
      id: String(selectedCity.id),
      name: selectedCity.name,
      latitude: selectedCity.latitude,
      longitude: selectedCity.longitude,
      units,
      weather: forecast ? toWeatherSummary(forecast) : undefined,
    });
  };

  const selectSavedLocation = (location: SavedLocation) => {
    onUnitsChange(location.units);
    weather.selectCity({
      id: Number(location.id),
      name: location.name,
      latitude: location.latitude,
      longitude: location.longitude,
    });
  };

  return { isCurrentCitySaved, saveSelectedCity, selectSavedLocation };
};

export interface AppProps {
  showDebugErrorTrigger?: boolean;
}

export function App({ showDebugErrorTrigger = true }: AppProps) {
  const [units, setUnits] = useState<Units>('metric');
  const [shouldThrowForecastError, setShouldThrowForecastError] = useState(false);
  const weather = useWeatherSearch({ units });
  const saved = useSavedLocations();
  const cityActions = useCityActions({ weather, saved, units, onUnitsChange: setUnits });

  const handleResetForecast = () => {
    setShouldThrowForecastError(false);
    weather.refreshForecast();
  };

  return (
    <main>
      <h1>Прогноз погоды</h1>
      <WeatherSearchSection
        units={units}
        onUnitsChange={setUnits}
        weather={weather}
        isCurrentCitySaved={cityActions.isCurrentCitySaved}
        onSaveCity={cityActions.saveSelectedCity}
      />
      {showDebugErrorTrigger && (
        <div>
          <button type="button" onClick={() => setShouldThrowForecastError(true)}>
            Вызвать ошибку прогноза
          </button>
        </div>
      )}
      <ErrorBoundary
        fallbackTitle="Не удалось отобразить прогноз погоды"
        onReset={handleResetForecast}
      >
        <ForecastRenderError shouldThrow={shouldThrowForecastError} />
        <ForecastSections weather={weather} units={units} />
      </ErrorBoundary>
      <SavedLocationsSection saved={saved} onSelect={cityActions.selectSavedLocation} />
    </main>
  );
}
