import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject, Dispatch, SetStateAction } from 'react';
import type { Units } from '../../types/weather';
import {
  weatherApi,
  type CityCandidate,
  type FetchWeatherResult,
  type WeatherApi,
} from '../../services/weatherApi';
import {
  getErrorMessage,
  isAbortError,
  useAbortController,
  useSyncedRef,
} from './useWeatherSearch.helpers';
import { useCitySearch } from './useWeatherSearch.city';
import type {
  ForecastLoadStatus,
  UseWeatherSearchOptions,
  UseWeatherSearchResult,
} from './useWeatherSearch.types';

export type * from './useWeatherSearch.types';

const DEFAULT_MIN_QUERY_LENGTH = 2;

interface ForecastSetters {
  setForecast: Dispatch<SetStateAction<FetchWeatherResult | null>>;
  setForecastCityId: Dispatch<SetStateAction<string | null>>;
  setForecastStatus: Dispatch<SetStateAction<ForecastLoadStatus>>;
  setForecastError: Dispatch<SetStateAction<string | null>>;
}

function resetForecastState(setters: ForecastSetters, status: ForecastLoadStatus = 'idle'): void {
  setters.setForecast(null);
  setters.setForecastCityId(null);
  setters.setForecastStatus(status);
  setters.setForecastError(null);
}

async function runForecastRequest(
  api: WeatherApi,
  city: CityCandidate,
  targetUnits: Units,
  controller: AbortController,
  release: (c: AbortController) => void,
  setters: ForecastSetters,
): Promise<void> {
  resetForecastState(setters, 'loading');
  try {
    const result = await api.fetchWeatherByCoords({
      latitude: city.latitude,
      longitude: city.longitude,
      units: targetUnits,
      signal: controller.signal,
    });
    if (controller.signal.aborted) return;
    setters.setForecast(result);
    setters.setForecastCityId(String(city.id));
    setters.setForecastStatus('success');
  } catch (err: unknown) {
    if (isAbortError(err, controller.signal)) return;
    resetForecastState(setters, 'error');
    setters.setForecastError(getErrorMessage(err, 'Не удалось загрузить прогноз погоды.'));
  } finally {
    release(controller);
  }
}

function useUnitsSync(
  units: Units,
  selectedCityRef: MutableRefObject<CityCandidate | null>,
  loadForecastFor: (city: CityCandidate, targetUnits: Units) => Promise<void>,
): void {
  const prevUnitsRef = useRef<Units>(units);
  useEffect(() => {
    if (prevUnitsRef.current === units) return;
    prevUnitsRef.current = units;
    if (selectedCityRef.current) void loadForecastFor(selectedCityRef.current, units);
  }, [units, selectedCityRef, loadForecastFor]);
}

function useForecastState() {
  const [forecast, setForecast] = useState<FetchWeatherResult | null>(null);
  const [forecastCityId, setForecastCityId] = useState<string | null>(null);
  const [forecastStatus, setForecastStatus] = useState<ForecastLoadStatus>('idle');
  const [forecastError, setForecastError] = useState<string | null>(null);
  const setters = useMemo<ForecastSetters>(
    () => ({ setForecast, setForecastCityId, setForecastStatus, setForecastError }),
    [],
  );
  return { forecast, forecastCityId, forecastStatus, forecastError, setters };
}

function useSelectedCity() {
  const [selectedCity, setSelectedCity] = useState<CityCandidate | null>(null);
  const selectedCityRef = useSyncedRef(selectedCity);
  const updateSelectedCity = useCallback(
    (city: CityCandidate | null): void => {
      selectedCityRef.current = city;
      setSelectedCity(city);
    },
    [selectedCityRef],
  );
  return { selectedCity, selectedCityRef, updateSelectedCity };
}

function useCityForecast(api: WeatherApi, units: Units) {
  const { selectedCity, selectedCityRef, updateSelectedCity } = useSelectedCity();
  const { setters, ...forecastState } = useForecastState();
  const unitsRef = useSyncedRef(units);
  const abort = useAbortController();

  const loadForecastFor = useCallback(
    async (city: CityCandidate, targetUnits: Units): Promise<void> => {
      await runForecastRequest(
        api,
        city,
        targetUnits,
        abort.replace(),
        abort.releaseIfCurrent,
        setters,
      );
    },
    [abort, api, setters],
  );

  const selectCity = useCallback(
    async (city: CityCandidate): Promise<void> => {
      updateSelectedCity(city);
      await loadForecastFor(city, unitsRef.current);
    },
    [loadForecastFor, unitsRef, updateSelectedCity],
  );

  const refreshForecast = useCallback(async (): Promise<void> => {
    if (selectedCityRef.current) await loadForecastFor(selectedCityRef.current, unitsRef.current);
  }, [loadForecastFor, selectedCityRef, unitsRef]);

  const clearSelection = useCallback((): void => {
    abort.clear();
    updateSelectedCity(null);
    resetForecastState(setters, 'idle');
  }, [abort, setters, updateSelectedCity]);

  useUnitsSync(units, selectedCityRef, loadForecastFor);
  return {
    selectedCity,
    ...forecastState,
    selectCity,
    refreshForecast,
    clearSelection,
    abortForecast: abort.clear,
  };
}

function buildWeatherSearchResult(
  search: ReturnType<typeof useCitySearch>,
  forecastState: ReturnType<typeof useCityForecast>,
): UseWeatherSearchResult {
  return {
    query: search.query,
    candidates: search.candidates,
    searchStatus: search.searchStatus,
    searchError: search.searchError,
    selectedCity: forecastState.selectedCity,
    forecast: forecastState.forecast,
    forecastCityId: forecastState.forecastCityId,
    forecastStatus: forecastState.forecastStatus,
    forecastError: forecastState.forecastError,
    setQuery: search.setQuery,
    searchCities: search.searchCities,
    clearSearch: search.clearSearch,
    selectCity: forecastState.selectCity,
    refreshForecast: forecastState.refreshForecast,
    clearSelection: forecastState.clearSelection,
  };
}

export function useWeatherSearch(options: UseWeatherSearchOptions): UseWeatherSearchResult {
  const { units } = options;
  const api = options.api ?? weatherApi;
  const minQueryLength = options.minQueryLength ?? DEFAULT_MIN_QUERY_LENGTH;
  const search = useCitySearch(api, minQueryLength);
  const forecastState = useCityForecast(api, units);

  const { abortSearch } = search;
  const { abortForecast } = forecastState;
  useEffect(
    () => () => {
      abortSearch();
      abortForecast();
    },
    [abortSearch, abortForecast],
  );

  return buildWeatherSearchResult(search, forecastState);
}
