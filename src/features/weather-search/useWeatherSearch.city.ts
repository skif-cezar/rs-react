import { useCallback, useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { CityCandidate, WeatherApi } from '../../services/weatherApi';
import {
  getErrorMessage,
  isAbortError,
  useAbortController,
  useSyncedRef,
} from './useWeatherSearch.helpers';
import type { WeatherSearchStatus } from './useWeatherSearch.types';

interface SearchSetters {
  setCandidates: Dispatch<SetStateAction<CityCandidate[]>>;
  setSearchStatus: Dispatch<SetStateAction<WeatherSearchStatus>>;
  setSearchError: Dispatch<SetStateAction<string | null>>;
}

function resetSearchState(setters: SearchSetters, status: WeatherSearchStatus = 'idle'): void {
  setters.setCandidates([]);
  setters.setSearchStatus(status);
  setters.setSearchError(null);
}

async function runSearchRequest(
  api: WeatherApi,
  targetQuery: string,
  controller: AbortController,
  release: (c: AbortController) => void,
  setters: SearchSetters,
): Promise<void> {
  resetSearchState(setters, 'loading');
  try {
    const results = await api.searchCity({ query: targetQuery, signal: controller.signal });
    if (controller.signal.aborted) return;
    setters.setCandidates(results.cities);
    setters.setSearchStatus('success');
  } catch (err: unknown) {
    if (isAbortError(err, controller.signal)) return;
    resetSearchState(setters, 'error');
    setters.setSearchError(getErrorMessage(err, 'Не удалось выполнить поиск города.'));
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

export function useCitySearch(api: WeatherApi, minQueryLength: number) {
  const { query, queryRef, updateQuery } = useQueryState();
  const { setters, ...searchState } = useSearchState();
  const abort = useAbortController();

  const searchCities = useCallback(
    async (overrideQuery?: string): Promise<void> => {
      const targetQuery = (overrideQuery ?? queryRef.current).trim();
      if (targetQuery.length < minQueryLength) {
        abort.clear();
        resetSearchState(setters, 'idle');
        return;
      }
      await runSearchRequest(api, targetQuery, abort.replace(), abort.releaseIfCurrent, setters);
    },
    [abort, api, minQueryLength, queryRef, setters],
  );

  const setQuery = useCallback(
    (nextQuery: string): void => {
      // Загрузка и ошибка относятся к прежнему запросу, а готовые результаты сохраняем.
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
    resetSearchState(setters, 'idle');
  }, [abort, setters, updateQuery]);

  return {
    query,
    ...searchState,
    setQuery,
    searchCities,
    clearSearch,
    abortSearch: abort.clear,
  };
}
