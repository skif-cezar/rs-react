import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WeatherApi } from '../../services/weatherApi';
import { useWeatherSearch } from './useWeatherSearch';
import { BERLIN, createApi, makeForecast, makeSearchResult } from './useWeatherSearch.fixtures';

function setupHook(api: WeatherApi = createApi()) {
  return renderHook(() => useWeatherSearch({ units: 'metric', api }));
}

describe('useWeatherSearch: initial state', () => {
  it('returns expected initial state before any search or selection', () => {
    const { result } = setupHook();

    expect(result.current.query).toBe('');
    expect(result.current.candidates).toEqual([]);
    expect(result.current.searchStatus).toBe('idle');
    expect(result.current.searchError).toBeNull();
    expect(result.current.selectedCity).toBeNull();
    expect(result.current.forecast).toBeNull();
    expect(result.current.forecastCityId).toBeNull();
    expect(result.current.forecastStatus).toBe('idle');
    expect(result.current.forecastError).toBeNull();
  });

  it('exposes all action handlers as functions initially', () => {
    const { result } = setupHook();

    expect(typeof result.current.setQuery).toBe('function');
    expect(typeof result.current.searchCities).toBe('function');
    expect(typeof result.current.clearSearch).toBe('function');
    expect(typeof result.current.selectCity).toBe('function');
    expect(typeof result.current.refreshForecast).toBe('function');
    expect(typeof result.current.clearSelection).toBe('function');
  });
});

describe('useWeatherSearch: city search', () => {
  it('searches cities and populates candidates on success', async () => {
    const searchCity = vi.fn().mockResolvedValue(makeSearchResult([BERLIN]));
    const { result } = setupHook(createApi({ searchCity }));

    await act(async () => {
      await result.current.searchCities('Berlin');
    });

    expect(searchCity).toHaveBeenCalledWith(expect.objectContaining({ query: 'Berlin' }));
    expect(result.current.searchStatus).toBe('success');
    expect(result.current.candidates).toEqual([BERLIN]);
    expect(result.current.searchError).toBeNull();
  });

  it('does not search while the query is being typed', () => {
    const searchCity = vi.fn();
    const { result } = setupHook(createApi({ searchCity }));

    act(() => result.current.setQuery('Berlin'));

    expect(result.current.query).toBe('Berlin');
    expect(result.current.searchStatus).toBe('idle');
    expect(searchCity).not.toHaveBeenCalled();
  });

  it('searches the current query once on submit', async () => {
    const searchCity = vi.fn().mockResolvedValue(makeSearchResult([BERLIN]));
    const { result } = setupHook(createApi({ searchCity }));

    act(() => result.current.setQuery('Berlin'));
    await act(() => result.current.searchCities());

    expect(searchCity).toHaveBeenCalledTimes(1);
    expect(searchCity).toHaveBeenCalledWith(expect.objectContaining({ query: 'Berlin' }));
  });
});

describe('useWeatherSearch: city selection', () => {
  it('selects a city and loads its forecast', async () => {
    const berlinForecast = makeForecast('metric', 14);
    const { result } = setupHook(
      createApi({ fetchWeatherByCoords: vi.fn().mockResolvedValue(berlinForecast) }),
    );

    await act(async () => {
      await result.current.selectCity(BERLIN);
    });

    expect(result.current.selectedCity).toEqual(BERLIN);
    expect(result.current.forecastStatus).toBe('success');
    expect(result.current.forecast).toEqual(berlinForecast);
    expect(result.current.forecastCityId).toBe(String(BERLIN.id));
  });

  it('preserves selected city and forecast when clearing search', async () => {
    const berlinForecast = makeForecast('metric', 14);
    const { result } = setupHook(
      createApi({
        searchCity: vi.fn().mockResolvedValue(makeSearchResult([BERLIN])),
        fetchWeatherByCoords: vi.fn().mockResolvedValue(berlinForecast),
      }),
    );

    act(() => result.current.setQuery('Berlin'));
    await act(() => result.current.searchCities());
    await act(() => result.current.selectCity(BERLIN));
    expect(result.current.candidates).toEqual([BERLIN]);
    act(() => result.current.clearSearch());

    expect(result.current.query).toBe('');
    expect(result.current.candidates).toEqual([]);
    expect(result.current.searchStatus).toBe('idle');
    expect(result.current.selectedCity).toEqual(BERLIN);
    expect(result.current.forecast).toEqual(berlinForecast);
  });
});
