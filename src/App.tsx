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
import type { ForecastLoadStatus } from './features/weather-search/useWeatherSearch.types';
import type { FetchWeatherResult } from './services/weatherForecast';
import type { SavedLocation, Units } from './types/weather';

interface ForecastSectionsProps {
  units: Units;
  cityName: string | null;
  admin1?: string | null;
  country?: string | null;
  forecast: FetchWeatherResult | null;
  status: ForecastLoadStatus;
  error: string | null;
  onRefresh: () => void;
  shouldThrow?: boolean;
}

const ForecastSections = ({
  units,
  cityName,
  admin1,
  country,
  forecast,
  status,
  error,
  onRefresh,
  shouldThrow = false,
}: ForecastSectionsProps) => {
  if (shouldThrow) {
    throw new Error('Тестовая ошибка рендеринга прогноза');
  }

  const tempUnit = forecast?.units.temperatureUnit ?? (units === 'metric' ? '°C' : '°F');
  const windUnit = forecast?.units.windSpeedUnit ?? (units === 'metric' ? 'km/h' : 'mph');

  return (
    <>
      <CurrentWeather
        cityName={cityName}
        admin1={admin1}
        country={country}
        current={forecast?.current}
        temperatureUnit={tempUnit}
        windSpeedUnit={windUnit}
        status={status}
        error={error}
      />
      <WeeklyForecast
        cityName={cityName}
        forecast={forecast}
        status={status}
        error={error}
        onRefresh={onRefresh}
      />
    </>
  );
};

function useAppWeatherState() {
  const [units, setUnits] = useState<Units>('metric');
  const [triggerForecastError, setTriggerForecastError] = useState(false);
  const weather = useWeatherSearch({ units });
  const savedLocations = useSavedLocations();

  const selectedCityId = weather.selectedCity ? String(weather.selectedCity.id) : null;
  const isCurrentCitySaved =
    selectedCityId !== null && savedLocations.locations.some((loc) => loc.id === selectedCityId);

  const handleSaveSelectedCity = () => {
    const city = weather.selectedCity;
    if (!city) return;
    const weatherSummary = weather.forecast ? toWeatherSummary(weather.forecast) : undefined;
    savedLocations.addLocation({
      id: String(city.id),
      name: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
      units,
      ...(weatherSummary ? { weather: weatherSummary } : {}),
    });
  };

  const handleSelectSavedLocation = (location: SavedLocation) => {
    setUnits(location.units);
    weather.selectCity({
      id: Number(location.id),
      name: location.name,
      latitude: location.latitude,
      longitude: location.longitude,
    });
  };

  return {
    units,
    setUnits,
    triggerForecastError,
    setTriggerForecastError,
    weather,
    savedLocations,
    isCurrentCitySaved,
    handleSaveSelectedCity,
    handleSelectSavedLocation,
  };
}

interface WeatherSearchSectionProps {
  units: Units;
  onUnitsChange: (units: Units) => void;
  weather: ReturnType<typeof useWeatherSearch>;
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
      selectedCityId={weather.selectedCity?.id ?? null}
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

const WeatherContentSections = ({ state }: { state: ReturnType<typeof useAppWeatherState> }) => {
  const { weather, savedLocations } = state;

  return (
    <>
      <ErrorBoundary
        fallbackTitle="Не удалось отобразить прогноз погоды"
        onReset={() => {
          state.setTriggerForecastError(false);
          weather.refreshForecast();
        }}
      >
        <ForecastSections
          units={state.units}
          cityName={weather.selectedCity?.name ?? null}
          admin1={weather.selectedCity?.admin1}
          country={weather.selectedCity?.country}
          forecast={weather.forecast}
          status={weather.forecastStatus}
          error={weather.forecastError}
          onRefresh={weather.refreshForecast}
          shouldThrow={state.triggerForecastError}
        />
      </ErrorBoundary>
      <ErrorBoundary fallbackTitle="Не удалось отобразить сохранённые локации">
        <SavedLocations
          locations={savedLocations.locations}
          notice={savedLocations.notice}
          onClearNotice={savedLocations.clearNotice}
          onSelect={state.handleSelectSavedLocation}
          onRefresh={savedLocations.refreshLocation}
          onRemove={savedLocations.removeLocation}
        />
      </ErrorBoundary>
    </>
  );
};

export interface AppProps {
  showDebugErrorTrigger?: boolean;
}

export function App({ showDebugErrorTrigger = import.meta.env.DEV }: AppProps) {
  const state = useAppWeatherState();

  return (
    <main>
      <h1>Прогноз погоды</h1>
      <WeatherSearchSection
        units={state.units}
        onUnitsChange={state.setUnits}
        weather={state.weather}
        isCurrentCitySaved={state.isCurrentCitySaved}
        onSaveCity={state.handleSaveSelectedCity}
      />
      {showDebugErrorTrigger && (
        <div>
          <button type="button" onClick={() => state.setTriggerForecastError(true)}>
            Вызвать ошибку прогноза
          </button>
        </div>
      )}
      <WeatherContentSections state={state} />
    </main>
  );
}
