import { act, renderHook } from '@testing-library/react';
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
    ({ activeUnits }: { activeUnits: Units }) =>
      useWeatherSearch({ units: activeUnits, api: createApi({ fetchWeatherByCoords }) }),
    { initialProps: { activeUnits: units } },
  );
}

describe('useWeatherSearch: forecast loading and units', () => {
  it('clears previous forecast during loading and links new city id', async () => {
    const osloDeferred = createDeferred<FetchWeatherResult>();
    const osloForecast = makeForecast('metric', 5);
    const fn = vi
      .fn()
      .mockResolvedValueOnce(makeForecast('metric', 16))
      .mockImplementationOnce(() => osloDeferred.promise);
    const { result } = renderForecastHook(fn);

    await act(() => result.current.selectCity(BERLIN));
    let osloPromise!: Promise<void>;
    act(() => {
      osloPromise = result.current.selectCity(OSLO);
    });

    expect(result.current.forecastStatus).toBe('loading');
    expect(result.current.forecast).toBeNull();
    expect(result.current.forecastCityId).toBeNull();

    await act(async () => {
      osloDeferred.resolve(osloForecast);
      await osloPromise;
    });

    expect(result.current.selectedCity).toEqual(OSLO);
    expect(result.current.forecast).toEqual(osloForecast);
    expect(result.current.forecastCityId).toBe(String(OSLO.id));
  });

  it('refetches forecast when units change while a city is selected', async () => {
    const imperialForecast = makeForecast('imperial', 68);
    const fn = vi
      .fn()
      .mockResolvedValueOnce(makeForecast('metric', 20))
      .mockResolvedValueOnce(imperialForecast);
    const { result, rerender } = renderForecastHook(fn, 'metric');

    await act(() => result.current.selectCity(BERLIN));
    rerender({ activeUnits: 'imperial' });
    await act(async () => {});

    expect(fn).toHaveBeenCalledTimes(2);
    expect(result.current.forecast).toEqual(imperialForecast);
  });
});

describe('useWeatherSearch: forecast abort and errors', () => {
  it('aborts previous forecast request when another city is selected first', async () => {
    const firstDeferred = createDeferred<FetchWeatherResult>();
    const secondForecast = makeForecast('metric', 8);
    const fn = vi
      .fn()
      .mockReturnValueOnce(firstDeferred.promise)
      .mockResolvedValueOnce(secondForecast);
    const { result } = renderForecastHook(fn);

    let firstPromise!: Promise<void>;
    act(() => {
      firstPromise = result.current.selectCity(BERLIN);
    });
    await act(() => result.current.selectCity(OSLO));

    const [firstParams] = fn.mock.calls[0] as [FetchWeatherParams];
    expect(firstParams.signal?.aborted).toBe(true);
    await act(async () => {
      firstDeferred.resolve(makeForecast('metric', 19));
      await firstPromise;
    });

    expect(result.current.forecast).toEqual(secondForecast);
  });

  it('captures forecast error without clearing selectedCity', async () => {
    const errorMessage = 'Превышено время ожидания ответа от сервера.';
    const fn = vi.fn().mockRejectedValue(new WeatherApiError('timeout', errorMessage));
    const { result } = renderForecastHook(fn);

    await act(() => result.current.selectCity(BERLIN));

    expect(result.current.selectedCity).toEqual(BERLIN);
    expect(result.current.forecastStatus).toBe('error');
    expect(result.current.forecastError).toBe(errorMessage);
  });
});
