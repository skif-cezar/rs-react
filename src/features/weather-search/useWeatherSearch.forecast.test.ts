import { useMemo } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  WeatherApiError,
  type FetchWeatherParams,
  type FetchWeatherResult,
} from '../../services/weatherApi';
import type { Units } from '../../types/weather';
import { useWeatherSearch } from './useWeatherSearch';
import { BERLIN, createApi, createDeferred, makeForecast, OSLO } from './useWeatherSearch.fixtures';

function renderForecastHook(
  fetchWeatherByCoords: (params: FetchWeatherParams) => Promise<FetchWeatherResult>,
  units: Units = 'metric',
) {
  return renderHook(
    ({ activeUnits }: { activeUnits: Units }) => {
      const api = useMemo(() => createApi({ fetchWeatherByCoords }), []);
      return useWeatherSearch({ units: activeUnits, api });
    },
    { initialProps: { activeUnits: units } },
  );
}

describe('useWeatherSearch: forecast loading', () => {
  it('clears previous forecast during loading and links new city id', async () => {
    const osloDeferred = createDeferred<FetchWeatherResult>();
    const osloForecast = makeForecast('metric', 5);
    const fn = vi
      .fn()
      .mockResolvedValueOnce(makeForecast('metric', 16))
      .mockImplementationOnce(() => osloDeferred.promise);
    const { result } = renderForecastHook(fn);

    act(() => {
      result.current.selectCity(BERLIN);
    });

    await waitFor(() => {
      expect(result.current.forecastStatus).toBe('success');
    });

    act(() => {
      result.current.selectCity(OSLO);
    });

    expect(result.current.forecastStatus).toBe('loading');
    expect(result.current.forecast).toBeNull();
    expect(result.current.forecastCityId).toBeNull();

    act(() => {
      osloDeferred.resolve(osloForecast);
    });

    await waitFor(() => {
      expect(result.current.forecastStatus).toBe('success');
    });

    expect(result.current.selectedCity).toEqual(OSLO);
    expect(result.current.forecast).toEqual(osloForecast);
    expect(result.current.forecastCityId).toBe(String(OSLO.id));
  });
});

describe('useWeatherSearch: forecast units', () => {
  it('refetches forecast when units change while a city is selected', async () => {
    const imperialForecast = makeForecast('imperial', 68);
    const fn = vi
      .fn()
      .mockResolvedValueOnce(makeForecast('metric', 20))
      .mockResolvedValueOnce(imperialForecast);
    const { result, rerender } = renderForecastHook(fn, 'metric');

    act(() => {
      result.current.selectCity(BERLIN);
    });

    await waitFor(() => {
      expect(result.current.forecastStatus).toBe('success');
    });

    rerender({ activeUnits: 'imperial' });

    await waitFor(() => {
      expect(fn).toHaveBeenCalledTimes(2);
      expect(result.current.forecastStatus).toBe('success');
      expect(result.current.forecast).toEqual(imperialForecast);
    });
  });
});

describe('useWeatherSearch: forecast abort', () => {
  it('aborts previous forecast request when another city is selected first', async () => {
    const firstDeferred = createDeferred<FetchWeatherResult>();
    const secondForecast = makeForecast('metric', 8);
    const fn = vi
      .fn()
      .mockReturnValueOnce(firstDeferred.promise)
      .mockResolvedValueOnce(secondForecast);
    const { result } = renderForecastHook(fn);

    act(() => {
      result.current.selectCity(BERLIN);
    });

    await waitFor(() => {
      expect(fn).toHaveBeenCalledTimes(1);
    });

    act(() => {
      result.current.selectCity(OSLO);
    });

    const [firstParams] = fn.mock.calls[0] as [FetchWeatherParams];
    expect(firstParams.signal?.aborted).toBe(true);

    act(() => {
      firstDeferred.resolve(makeForecast('metric', 19));
    });

    await waitFor(() => {
      expect(result.current.forecastStatus).toBe('success');
    });

    expect(result.current.forecast).toEqual(secondForecast);
  });
});

describe('useWeatherSearch: forecast errors', () => {
  it('captures forecast error without clearing selectedCity', async () => {
    const errorMessage = 'Превышено время ожидания ответа от сервера.';
    const fn = vi.fn().mockRejectedValue(new WeatherApiError('timeout', errorMessage));
    const { result } = renderForecastHook(fn);

    act(() => {
      result.current.selectCity(BERLIN);
    });

    await waitFor(() => {
      expect(result.current.forecastStatus).toBe('error');
    });

    expect(result.current.selectedCity).toEqual(BERLIN);
    expect(result.current.forecastError).toBe(errorMessage);
  });
});
