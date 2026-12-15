import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { weatherApi } from './services/weatherApi';
import type { CityCandidate, FetchWeatherResult } from './services/weatherApi';

vi.mock('./services/weatherApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./services/weatherApi')>();
  return {
    ...actual,
    weatherApi: {
      searchCity: vi.fn(),
      fetchWeatherByCoords: vi.fn(),
    },
  };
});

const BERLIN_CITY: CityCandidate = {
  id: 2950159,
  name: 'Berlin',
  admin1: 'Land Berlin',
  country: 'Germany',
  latitude: 52.52437,
  longitude: 13.41053,
  timezone: 'Europe/Berlin',
};

const BERLIN_FORECAST: FetchWeatherResult = {
  units: { units: 'metric', temperatureUnit: '°C', windSpeedUnit: 'km/h' },
  current: {
    temperature: 14,
    weatherCode: 1,
    humidityPercent: 60,
    windSpeed: 12,
    precipitationProbabilityPercent: 10,
    uvIndex: 2,
    fetchedAt: 1765610400000,
  },
  daily: [{ date: '2026-12-13', weatherCode: 2, tempMin: 2, tempMax: 7 }],
};

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('searches a city, selects a candidate, and renders current weather and weekly forecast', async () => {
    const user = userEvent.setup({ delay: null });
    vi.mocked(weatherApi.searchCity).mockResolvedValue({ cities: [BERLIN_CITY] });
    vi.mocked(weatherApi.fetchWeatherByCoords).mockResolvedValue(BERLIN_FORECAST);

    render(<App />);
    await user.type(screen.getByRole('searchbox', { name: /город/iu }), 'Berlin');
    await user.click(screen.getByRole('button', { name: /найти/iu }));
    await user.click(await screen.findByRole('button', { name: /berlin/iu }));

    const currentSection = await screen.findByRole('region', { name: /текущая погода/iu });
    expect(within(currentSection).getByRole('heading', { name: /berlin/iu })).toBeInTheDocument();
    expect(within(currentSection).getByText(/land berlin, germany/iu)).toBeInTheDocument();
    expect(within(currentSection).getByText(/14°c/iu)).toBeInTheDocument();
    expect(within(currentSection).getByText(/преимущественно ясно/iu)).toBeInTheDocument();

    const weeklySection = screen.getByRole('region', { name: /недельный прогноз/iu });
    expect(within(weeklySection).getByText(/переменная облачность/iu)).toBeInTheDocument();
    expect(within(weeklySection).getByText(/2°c \/ 7°c/iu)).toBeInTheDocument();
  }, 10_000);
});
