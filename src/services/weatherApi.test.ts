import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWeatherApi, WeatherApiError } from './weatherApi';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockFetchJson(body: unknown, status = 200) {
  return vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(body, status));
}

function createAbortableJsonResponse(signal: AbortSignal): Response {
  const json = vi.fn<Response['json']>(
    () =>
      new Promise((_resolve, reject) => {
        const abortError = new DOMException('Aborted', 'AbortError');
        if (signal.aborted) {
          reject(abortError);
          return;
        }
        signal.addEventListener('abort', () => reject(abortError), { once: true });
      }),
  );
  return { ok: true, status: 200, json } as unknown as Response;
}

function createHangingJsonResponse(delayMs: number): Response {
  const json = vi.fn<Response['json']>(
    () =>
      new Promise((_resolve, reject) => {
        setTimeout(() => reject(new DOMException('Aborted', 'AbortError')), delayMs);
      }),
  );
  return { ok: true, status: 200, json } as unknown as Response;
}

describe('weatherApi.searchCity', () => {
  it('returns empty list for blank query without calling fetch', async () => {
    const fetchFn = vi.fn<typeof fetch>();
    const api = createWeatherApi({ fetchFn });

    const res = await api.searchCity({ query: '   ' });
    expect(res.cities).toEqual([]);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('maps geocoding candidates and passes query params', async () => {
    const rawCandidate = {
      id: 2950159,
      name: 'Berlin',
      country_code: 'DE',
      country: 'Germany',
      admin1: 'State of Berlin',
      latitude: 52.52437,
      longitude: 13.41053,
      timezone: 'Europe/Berlin',
    };
    const { country_code: _countryCode, ...baseCandidate } = rawCandidate;
    const fetchFn = mockFetchJson({ results: [rawCandidate] });
    const api = createWeatherApi({ fetchFn });

    const res = await api.searchCity({ query: 'Berlin', count: 5, language: 'de' });
    expect(res.cities).toEqual([{ ...baseCandidate, countryCode: 'DE' }]);

    const calledUrl = String(fetchFn.mock.calls[0]?.[0]);
    expect(calledUrl).toContain('name=Berlin');
    expect(calledUrl).toContain('count=5');
    expect(calledUrl).toContain('language=de');
  });

  it('returns empty list when geocoder omits results', async () => {
    const api = createWeatherApi({ fetchFn: mockFetchJson({}) });
    const res = await api.searchCity({ query: 'NonexistentCity12345' });
    expect(res.cities).toEqual([]);
  });
});

describe('weatherApi.fetchWeatherByCoords — metric units', () => {
  it('requests metric units (celsius and kmh) and maps daily forecast', async () => {
    const fetchFn = mockFetchJson({
      current: {
        time: '2026-12-13T07:00',
        temperature_2m: 4,
        relative_humidity_2m: 80,
        wind_speed_10m: 14,
        weather_code: 1,
        uv_index: 1.5,
      },
      hourly: { time: ['2026-12-13T07:00'], precipitation_probability: [20] },
      daily: {
        time: ['2026-12-13'],
        weather_code: [1],
        temperature_2m_min: [1],
        temperature_2m_max: [6],
      },
    });
    const api = createWeatherApi({ fetchFn, now: () => 1765610400000 });

    const res = await api.fetchWeatherByCoords({
      latitude: 59.9139,
      longitude: 10.7522,
      units: 'metric',
    });
    const calledUrl = String(fetchFn.mock.calls[0]?.[0]);

    expect(calledUrl).toContain('temperature_unit=celsius');
    expect(calledUrl).toContain('wind_speed_unit=kmh');
    expect(res.units).toEqual({ units: 'metric', temperatureUnit: '°C', windSpeedUnit: 'km/h' });
    expect(res.current.humidityPercent).toBe(80);
    expect(res.current.precipitationProbabilityPercent).toBe(20);
    expect(res.current.uvIndex).toBe(1.5);
  });
});

describe('weatherApi.fetchWeatherByCoords — imperial and missing optional metrics', () => {
  it('sets missing optional metrics to null instead of 0', async () => {
    const fetchFn = mockFetchJson({
      current: {
        time: '2026-12-13T07:00',
        temperature_2m: 45,
        relative_humidity_2m: null,
        wind_speed_10m: 9,
        weather_code: 0,
        uv_index: undefined,
      },
      hourly: { time: ['2026-12-13T07:00'], precipitation_probability: [null] },
      daily: {
        time: ['2026-12-13'],
        weather_code: [0],
        temperature_2m_min: [38],
        temperature_2m_max: [50],
      },
    });
    const api = createWeatherApi({ fetchFn, now: () => 1765610400000 });

    const res = await api.fetchWeatherByCoords({
      latitude: 40.7128,
      longitude: -74.006,
      units: 'imperial',
    });
    const calledUrl = String(fetchFn.mock.calls[0]?.[0]);

    expect(calledUrl).toContain('temperature_unit=fahrenheit');
    expect(calledUrl).toContain('wind_speed_unit=mph');
    expect(res.current.humidityPercent).toBeNull();
    expect(res.current.precipitationProbabilityPercent).toBeNull();
    expect(res.current.uvIndex).toBeNull();
  });
});

describe('weatherApi — network and HTTP errors', () => {
  it('classifies network errors and HTTP status errors', async () => {
    const netApi = createWeatherApi({
      fetchFn: vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch')),
    });
    await expect(
      netApi.fetchWeatherByCoords({ latitude: 50, longitude: 10, units: 'metric' }),
    ).rejects.toMatchObject<Partial<WeatherApiError>>({ name: 'WeatherApiError', code: 'network' });

    const httpApi = createWeatherApi({
      fetchFn: mockFetchJson({ reason: 'Too many requests' }, 429),
    });
    await expect(httpApi.searchCity({ query: 'Paris' })).rejects.toMatchObject<
      Partial<WeatherApiError>
    >({ name: 'WeatherApiError', code: 'rate_limit', status: 429 });
  });
});

describe('weatherApi — abort and timeout errors', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('aborts when external AbortSignal is triggered during body parsing', async () => {
    const controller = new AbortController();
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(createAbortableJsonResponse(controller.signal));
    const api = createWeatherApi({ fetchFn });

    const promise = api.searchCity({ query: 'Madrid', signal: controller.signal });
    controller.abort();

    await expect(promise).rejects.toMatchObject<Partial<WeatherApiError>>({
      name: 'WeatherApiError',
      code: 'aborted',
    });
  });

  it('times out when response body takes longer than timeoutMs', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(createHangingJsonResponse(50));
    const api = createWeatherApi({ fetchFn, timeoutMs: 25 });

    const promise = api.fetchWeatherByCoords({
      latitude: 52.52,
      longitude: 13.405,
      units: 'metric',
    });
    const assertion = expect(promise).rejects.toMatchObject<Partial<WeatherApiError>>({
      name: 'WeatherApiError',
      code: 'timeout',
    });

    await Promise.all([vi.advanceTimersByTimeAsync(100), assertion]);
  });
});
