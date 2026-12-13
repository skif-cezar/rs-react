import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Units } from '../../types/weather';
import {
  weatherApi,
  type CityCandidate,
  type FetchWeatherResult,
  type WeatherApi,
} from '../../services/weatherApi';
import { getErrorMessage, isAbortError, useAbortController } from './useWeatherSearch.helpers';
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

function useCityForecast(api: WeatherApi, units: Units) {
  const [selectedCity, setSelectedCity] = useState<CityCandidate | null>(null);
  const [refreshSeq, setRefreshSeq] = useState<number>(0);
  const { setters, ...forecastState } = useForecastState();
  const abort = useAbortController();

  const selectCity = useCallback((city: CityCandidate): void => {
    setSelectedCity(city);
  }, []);

  const refreshForecast = useCallback((): void => {
    setRefreshSeq((prev) => prev + 1);
  }, []);

  const clearSelection = useCallback((): void => {
    abort.clear();
    setSelectedCity(null);
    resetForecastState(setters, 'idle');
  }, [abort, setters]);

  useEffect(() => {
    if (!selectedCity) return;

    const controller = abort.replace();
    void runForecastRequest(api, selectedCity, units, controller, abort.releaseIfCurrent, setters);

    return () => {
      controller.abort();
    };
    // refreshSeq намеренно перезапускает эффект при вызове refreshForecast()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity, units, refreshSeq, api, setters, abort]);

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
