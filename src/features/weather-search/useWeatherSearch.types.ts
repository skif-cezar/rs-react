import type { Units } from '../../types/weather';
import type { CityCandidate, FetchWeatherResult, WeatherApi } from '../../services/weatherApi';

export type WeatherSearchStatus = 'idle' | 'loading' | 'success' | 'error';
export type ForecastLoadStatus = 'idle' | 'loading' | 'success' | 'error';

export interface CitySearchTrigger {
  query: string;
  requestId: number;
}

export interface ForecastTrigger {
  city: CityCandidate | null;
  units: Units;
  requestId: number;
}

export interface UseWeatherSearchOptions {
  units: Units;
  api?: WeatherApi;
  minQueryLength?: number;
}

export interface UseWeatherSearchResult {
  query: string;
  candidates: CityCandidate[];
  searchStatus: WeatherSearchStatus;
  searchError: string | null;
  selectedCity: CityCandidate | null;
  forecast: FetchWeatherResult | null;
  forecastCityId: string | null;
  forecastStatus: ForecastLoadStatus;
  forecastError: string | null;
  setQuery: (nextQuery: string) => void;
  searchCities: (overrideQuery?: string) => void;
  clearSearch: () => void;
  selectCity: (city: CityCandidate) => Promise<void>;
  refreshForecast: () => Promise<void>;
  clearSelection: () => void;
}
