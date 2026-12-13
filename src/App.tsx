import { useState } from 'react';
import type { Units } from './types/weather';
import type { FetchWeatherResult } from './services/weatherApi';
import {
  useWeatherSearch,
  type ForecastLoadStatus,
} from './features/weather-search/useWeatherSearch';
import { SearchBar } from './components/SearchBar';
import { CityCandidates } from './components/CityCandidates';
import { CurrentWeather } from './components/CurrentWeather';
import { WeeklyForecast } from './components/WeeklyForecast';

interface ForecastSectionsProps {
  units: Units;
  cityName: string | null;
  admin1?: string | null;
  country?: string | null;
  forecast: FetchWeatherResult | null;
  status: ForecastLoadStatus;
  error: string | null;
  onRefresh: () => Promise<void>;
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
}: ForecastSectionsProps) => {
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

export function App() {
  const [units, setUnits] = useState<Units>('metric');
  const weather = useWeatherSearch({ units });

  return (
    <main>
      <h1>Прогноз погоды</h1>
      <SearchBar
        query={weather.query}
        units={units}
        onQueryChange={weather.setQuery}
        onUnitsChange={setUnits}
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
      <ForecastSections
        units={units}
        cityName={weather.selectedCity?.name ?? null}
        admin1={weather.selectedCity?.admin1}
        country={weather.selectedCity?.country}
        forecast={weather.forecast}
        status={weather.forecastStatus}
        error={weather.forecastError}
        onRefresh={weather.refreshForecast}
      />
    </main>
  );
}
