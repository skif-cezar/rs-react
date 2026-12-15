import { describe, expect, it, vi } from 'vitest';
import { executeDetailsLoad, executeRefresh, type RequestDeps } from './savedLocationsRequests';
import type { SavedLocation } from '../../types/weather';
import type { FetchWeatherResult } from '../../services/weatherApi';
import type { DetailsById } from './types';

const target: SavedLocation = {
  id: 'loc-1',
  name: 'Berlin',
  latitude: 52.52,
  longitude: 13.405,
  units: 'metric',
  status: 'idle',
};

const weatherResult = { temp: 15 } as unknown as FetchWeatherResult;

const createDeps = (initialDetails: DetailsById = {}) => {
  let details = initialDetails;
  const dispatch = vi.fn();
  const setDetailsById = vi.fn((updater) => {
    details = typeof updater === 'function' ? updater(details) : updater;
  });
  const mapToSummary = vi.fn((res) => ({ temp: (res as unknown as { temp: number }).temp }));
  const api = {
    fetchWeatherByCoords: vi.fn().mockResolvedValue(weatherResult),
  };

  const deps: RequestDeps = {
    api: api as unknown as RequestDeps['api'],
    mapToSummary: mapToSummary as unknown as RequestDeps['mapToSummary'],
    dispatch,
    setDetailsById: setDetailsById as unknown as RequestDeps['setDetailsById'],
  };

  return { deps, api, dispatch, setDetailsById, getDetails: () => details };
};

describe('savedLocationsRequests - executeRefresh', () => {
  it('обновляет сводку и детали, если локация уже есть в details', async () => {
    const existing = {
      data: { temp: 10 } as unknown as FetchWeatherResult,
      status: 'success' as const,
    };
    const { deps, dispatch, getDetails } = createDeps({ 'loc-1': existing });
    const controller = new AbortController();

    await executeRefresh(target, controller, deps);

    expect(dispatch).toHaveBeenCalledWith({
      type: 'location/refreshStarted',
      payload: { id: 'loc-1' },
    });
    expect(getDetails()['loc-1']).toEqual({ data: weatherResult, status: 'success' });
    expect(dispatch).toHaveBeenCalledWith({
      type: 'location/refreshSucceeded',
      payload: { id: 'loc-1', weather: { temp: 15 } },
    });
  });

  it('не трогает details, если локации нет в prev', async () => {
    const { deps, getDetails } = createDeps({});
    await executeRefresh(target, new AbortController(), deps);
    expect(getDetails()).toEqual({});
  });

  it('обрабатывает обычную ошибку и игнорирует abort', async () => {
    const { deps, api, dispatch } = createDeps();
    api.fetchWeatherByCoords.mockRejectedValueOnce(new Error('Network error'));

    await executeRefresh(target, new AbortController(), deps);
    expect(dispatch).toHaveBeenCalledWith({
      type: 'location/refreshFailed',
      payload: { id: 'loc-1', error: expect.any(String) },
    });

    const controller = new AbortController();
    const abortErr = Object.assign(new Error('Aborted'), { name: 'AbortError' });
    api.fetchWeatherByCoords.mockRejectedValueOnce(abortErr);
    controller.abort();

    await executeRefresh(target, controller, deps);
    // Только старт + одна ошибка из первого теста
    expect(dispatch).toHaveBeenCalledTimes(3);
  });
});

describe('savedLocationsRequests - executeDetailsLoad', () => {
  it('сохраняет предыдущие data при загрузке и при ошибке', async () => {
    const prevData = { temp: 12 } as unknown as FetchWeatherResult;
    const { deps, api, getDetails } = createDeps({
      'loc-1': { data: prevData, status: 'success' },
    });

    let resolveFetch!: (value: FetchWeatherResult) => void;
    api.fetchWeatherByCoords.mockImplementationOnce(
      () =>
        new Promise<FetchWeatherResult>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const pending = executeDetailsLoad(target, new AbortController(), deps);
    expect(getDetails()['loc-1']).toEqual({ data: prevData, status: 'loading' });

    resolveFetch(weatherResult);
    await pending;
    expect(getDetails()['loc-1']).toEqual({ data: weatherResult, status: 'success' });

    api.fetchWeatherByCoords.mockRejectedValueOnce(new Error('Fail'));
    await executeDetailsLoad(target, new AbortController(), deps);
    expect(getDetails()['loc-1']).toMatchObject({ data: weatherResult, status: 'error' });
  });

  it('выходит без обновления, если сигнал отменён', async () => {
    const { deps, api, dispatch } = createDeps();
    const controller = new AbortController();
    api.fetchWeatherByCoords.mockImplementationOnce(() => {
      controller.abort();
      return Promise.resolve(weatherResult);
    });

    await executeDetailsLoad(target, controller, deps);
    expect(dispatch).toHaveBeenCalledTimes(0);
  });
});
