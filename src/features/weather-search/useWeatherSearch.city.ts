import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { CityCandidate, WeatherApi } from '../../services/weatherApi';
import { translateCityQuery } from '../../services/translateCityQuery';
import { getErrorMessage, isAbortError } from '../../utils/errors';
import { useAbortController, useSyncedRef } from './useWeatherSearch.helpers';
import type { CitySearchTrigger, WeatherSearchStatus } from './useWeatherSearch.types';

const CITY_SEARCH_LANGUAGE = 'ru';

interface SearchSetters {
  setCandidates: Dispatch<SetStateAction<CityCandidate[]>>;
  setSearchStatus: Dispatch<SetStateAction<WeatherSearchStatus>>;
  setSearchError: Dispatch<SetStateAction<string | null>>;
}

function resetSearchState(
  setters: SearchSetters,
  status: WeatherSearchStatus = 'idle',
  error: string | null = null,
): void {
  setters.setCandidates([]);
  setters.setSearchStatus(status);
  setters.setSearchError(error);
}

async function resolveTranslatedCities(
  api: WeatherApi,
  targetQuery: string,
  signal: AbortSignal,
): Promise<CityCandidate[] | null> {
  try {
    const translatedQuery = await translateCityQuery(targetQuery, signal);
    if (signal.aborted) return null;

    const isDifferentQuery =
      translatedQuery !== null &&
      translatedQuery.trim().toLowerCase() !== targetQuery.trim().toLowerCase();

    if (!isDifferentQuery) return [];

    const secondResults = await api.searchCity({
      query: translatedQuery,
      language: CITY_SEARCH_LANGUAGE,
      signal,
    });
    if (signal.aborted) return null;

    return secondResults.cities;
  } catch (translationError: unknown) {
    if (isAbortError(translationError, signal)) return null;
    return [];
  }
}

async function executeCitySearch(
  api: WeatherApi,
  targetQuery: string,
  controller: AbortController,
  release: (c: AbortController) => void,
  setters: SearchSetters,
): Promise<void> {
  resetSearchState(setters, 'loading');

  try {
    const firstResults = await api.searchCity({
      query: targetQuery,
      language: CITY_SEARCH_LANGUAGE,
      signal: controller.signal,
    });
    if (controller.signal.aborted) return;

    let cities = firstResults.cities;

    if (cities.length === 0) {
      const fallbackCities = await resolveTranslatedCities(api, targetQuery, controller.signal);
      if (controller.signal.aborted || fallbackCities === null) return;
      cities = fallbackCities;
    }

    setters.setCandidates(cities);
    setters.setSearchStatus('success');
    setters.setSearchError(null);
  } catch (err: unknown) {
    if (isAbortError(err, controller.signal)) return;

    const message = getErrorMessage(err, 'Не удалось выполнить поиск города.');
    resetSearchState(setters, 'error', message);
  } finally {
    release(controller);
  }
}

function useQueryState() {
  const [query, setQueryState] = useState<string>('');
  const queryRef = useSyncedRef(query);
  const updateQuery = useCallback(
    (nextQuery: string): void => {
      queryRef.current = nextQuery;
      setQueryState(nextQuery);
    },
    [queryRef],
  );
  return { query, queryRef, updateQuery };
}

function useSearchState() {
  const [candidates, setCandidates] = useState<CityCandidate[]>([]);
  const [searchStatus, setSearchStatus] = useState<WeatherSearchStatus>('idle');
  const [searchError, setSearchError] = useState<string | null>(null);
  const setters = useMemo<SearchSetters>(
    () => ({ setCandidates, setSearchStatus, setSearchError }),
    [],
  );
  return { candidates, searchStatus, searchError, setters };
}

function useCitySearchEffect(
  api: WeatherApi,
  minQueryLength: number,
  searchTrigger: CitySearchTrigger,
  abort: ReturnType<typeof useAbortController>,
  setters: SearchSetters,
): void {
  useEffect(() => {
    if (searchTrigger.requestId === 0) return;

    if (searchTrigger.query.length < minQueryLength) {
      abort.clear();
      resetSearchState(setters, 'idle');
      return;
    }

    const controller = abort.replace();
    void executeCitySearch(api, searchTrigger.query, controller, abort.releaseIfCurrent, setters);

    return () => {
      abort.releaseIfCurrent(controller);
      controller.abort();
    };
  }, [abort, api, minQueryLength, searchTrigger, setters]);
}

export function useCitySearch(api: WeatherApi, minQueryLength: number) {
  const { query, queryRef, updateQuery } = useQueryState();
  const { setters, ...searchState } = useSearchState();
  const [searchTrigger, setSearchTrigger] = useState<CitySearchTrigger>({
    query: '',
    requestId: 0,
  });
  const abort = useAbortController();

  useCitySearchEffect(api, minQueryLength, searchTrigger, abort, setters);

  const searchCities = useCallback(
    (overrideQuery?: string): void => {
      const targetQuery = (overrideQuery ?? queryRef.current).trim();
      setSearchTrigger((prev) => ({ query: targetQuery, requestId: prev.requestId + 1 }));
    },
    [queryRef],
  );

  const setQuery = useCallback(
    (nextQuery: string): void => {
      if (nextQuery.trim() !== queryRef.current.trim()) {
        abort.clear();
        setters.setSearchStatus((status) => (status === 'success' ? status : 'idle'));
        setters.setSearchError(null);
      }
      updateQuery(nextQuery);
    },
    [abort, queryRef, setters, updateQuery],
  );

  const clearSearch = useCallback((): void => {
    abort.clear();
    updateQuery('');
    setSearchTrigger({ query: '', requestId: 0 });
    resetSearchState(setters, 'idle');
  }, [abort, setters, updateQuery]);

  return { query, ...searchState, setQuery, searchCities, clearSearch, abortSearch: abort.clear };
}
