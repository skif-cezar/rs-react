import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { SearchCityResult } from '../../services/weatherApi';
import { useWeatherSearch } from './useWeatherSearch';
import {
  BERLIN,
  createApi,
  createDeferred,
  makeSearchResult,
  OSLO,
} from './useWeatherSearch.fixtures';

function setupSearch() {
  const pending = createDeferred<SearchCityResult>();
  const searchCity = vi.fn().mockReturnValue(pending.promise);
  const api = createApi({ searchCity });
  const { result } = renderHook(() => useWeatherSearch({ units: 'metric', api }));
  return { result, searchCity, pending };
}

async function searchBerlin(
  result: ReturnType<typeof setupSearch>['result'],
  searchCity: ReturnType<typeof setupSearch>['searchCity'],
) {
  searchCity.mockResolvedValueOnce(makeSearchResult([BERLIN]));
  act(() => result.current.searchCities('Berlin'));
  await waitFor(() => {
    expect(result.current.searchStatus).toBe('success');
    expect(result.current.candidates).toEqual([BERLIN]);
  });
}

describe('useWeatherSearch: editing during a search', () => {
  it.each(['Oslo', ''])('cancels the active search when text becomes "%s"', async (nextQuery) => {
    const { result, searchCity, pending } = setupSearch();

    act(() => {
      result.current.setQuery('Berlin');
      result.current.searchCities();
    });

    await waitFor(() => {
      expect(searchCity).toHaveBeenCalledTimes(1);
    });

    act(() => {
      result.current.setQuery(nextQuery);
    });

    act(() => {
      pending.resolve(makeSearchResult([BERLIN]));
    });

    await waitFor(() => {
      expect(searchCity.mock.calls[0]?.[0].signal.aborted).toBe(true);
      expect(result.current.searchStatus).toBe('idle');
      expect(result.current.candidates).toEqual([]);
    });
  });
});

describe('useWeatherSearch: previous candidates', () => {
  it('keeps completed results while the text is edited', async () => {
    const { result, searchCity } = setupSearch();
    await searchBerlin(result, searchCity);

    act(() => result.current.setQuery('Oslo'));

    expect(result.current.candidates).toEqual([BERLIN]);
    expect(result.current.searchStatus).toBe('success');
  });

  it('clears them as soon as a new search starts', async () => {
    const { result, searchCity, pending } = setupSearch();
    await searchBerlin(result, searchCity);

    act(() => result.current.searchCities('Oslo'));
    expect(result.current.searchStatus).toBe('loading');
    expect(result.current.candidates).toEqual([]);

    act(() => pending.resolve(makeSearchResult([OSLO])));
    await waitFor(() => {
      expect(result.current.searchStatus).toBe('success');
      expect(result.current.candidates).toEqual([OSLO]);
    });
  });
});

describe('useWeatherSearch: previous error', () => {
  it.each(['Oslo', ''])('resets the error when text becomes "%s"', async (nextQuery) => {
    const { result, searchCity } = setupSearch();
    searchCity.mockRejectedValueOnce(new Error('Сеть недоступна'));

    act(() => {
      result.current.setQuery('Berlin');
      result.current.searchCities();
    });

    await waitFor(() => {
      expect(result.current.searchStatus).toBe('error');
      expect(result.current.searchError).toBe('Сеть недоступна');
    });

    act(() => {
      result.current.setQuery(nextQuery);
    });

    expect(result.current.searchStatus).toBe('idle');
    expect(result.current.searchError).toBeNull();
    expect(searchCity).toHaveBeenCalledTimes(1);
  });
});
