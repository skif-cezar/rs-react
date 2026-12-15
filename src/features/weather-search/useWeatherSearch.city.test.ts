import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCitySearch } from './useWeatherSearch.city';
import type { CityCandidate, WeatherApi } from '../../services/weatherApi';
import { translateCityQuery } from '../../services/translateCityQuery';

vi.mock('../../services/translateCityQuery', () => ({
  translateCityQuery: vi.fn(),
}));

const makeCity = (name: string): CityCandidate =>
  ({ id: name, name, latitude: 0, longitude: 0 }) as unknown as CityCandidate;

const api = {
  searchCity: vi.fn(),
};

describe('useCitySearch - успешный перевод запроса', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('использует переведённый запрос, если первый поиск вернул пустой список', async () => {
    const translatedCity = makeCity('Munich');
    api.searchCity
      .mockResolvedValueOnce({ cities: [] })
      .mockResolvedValueOnce({ cities: [translatedCity] });
    vi.mocked(translateCityQuery).mockResolvedValueOnce('Munich');

    const { result } = renderHook(() => useCitySearch(api as unknown as WeatherApi, 2));

    act(() => {
      result.current.searchCities('Мюнхен');
    });

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(translateCityQuery).toHaveBeenCalledWith('Мюнхен', expect.any(AbortSignal));
    expect(api.searchCity).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ query: 'Munich', language: 'ru' }),
    );
    expect(result.current.candidates).toEqual([translatedCity]);
    expect(result.current.searchStatus).toBe('success');
  });
});

describe('useCitySearch - совпадение или ошибка перевода', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('возвращает пустой список, если перевод совпадает с исходным запросом или упал с ошибкой', async () => {
    api.searchCity.mockResolvedValueOnce({ cities: [] });
    vi.mocked(translateCityQuery).mockResolvedValueOnce('berlin');

    const { result } = renderHook(() => useCitySearch(api as unknown as WeatherApi, 2));

    act(() => {
      result.current.setQuery('Berlin');
      result.current.searchCities();
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(api.searchCity).toHaveBeenCalledTimes(1);
    expect(result.current.candidates).toEqual([]);
    expect(result.current.searchStatus).toBe('success');

    api.searchCity.mockResolvedValueOnce({ cities: [] });
    vi.mocked(translateCityQuery).mockRejectedValueOnce(new Error('Translate down'));

    act(() => {
      result.current.searchCities('Berlin');
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.candidates).toEqual([]);
    expect(result.current.searchStatus).toBe('success');
  });
});

describe('useCitySearch - сброс, короткие запросы и ошибки API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('сбрасывает состояние при clearSearch и обрабатывает короткий запрос или ошибку API', async () => {
    const city = makeCity('Paris');
    api.searchCity.mockResolvedValueOnce({ cities: [city] });

    const { result } = renderHook(() => useCitySearch(api as unknown as WeatherApi, 3));

    act(() => {
      result.current.searchCities('Pa');
    });
    expect(result.current.searchStatus).toBe('idle');
    expect(api.searchCity).not.toHaveBeenCalled();

    act(() => {
      result.current.searchCities('Paris');
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.candidates).toEqual([city]);

    act(() => {
      result.current.clearSearch();
    });
    expect(result.current.query).toBe('');
    expect(result.current.candidates).toEqual([]);
    expect(result.current.searchStatus).toBe('idle');

    api.searchCity.mockRejectedValueOnce(new Error('API error'));
    act(() => {
      result.current.searchCities('Rome');
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.searchStatus).toBe('error');
    expect(result.current.searchError).toBeTruthy();
  });
});
