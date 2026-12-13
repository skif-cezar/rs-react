import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WeeklyForecast } from './WeeklyForecast';
import type { FetchWeatherResult } from '../services/weatherApi';

const SAMPLE_FORECAST: FetchWeatherResult = {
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
  daily: [
    { date: '2026-12-13', weatherCode: 2, tempMin: 2, tempMax: 7 },
    { date: '2026-12-14', weatherCode: 61, tempMin: 0, tempMax: 4 },
  ],
};

const renderForecast = (overrides: Partial<Parameters<typeof WeeklyForecast>[0]> = {}) =>
  render(
    <WeeklyForecast cityName="Berlin" forecast={SAMPLE_FORECAST} status="success" {...overrides} />,
  );

describe('WeeklyForecast states', () => {
  it('renders loading state with city name', () => {
    renderForecast({ forecast: null, status: 'loading' });

    expect(screen.getByRole('region', { name: /недельный прогноз/iu })).toBeInTheDocument();
    expect(screen.getByText(/загрузка прогноза для berlin/iu)).toBeInTheDocument();
  });

  it('renders empty state when daily forecast list is empty', () => {
    renderForecast({ cityName: 'Oslo', forecast: { ...SAMPLE_FORECAST, daily: [] } });

    expect(screen.getByText(/недельный прогноз недоступен/iu)).toBeInTheDocument();
  });

  it('renders error message and retries via Повторить button', async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();

    renderForecast({ forecast: null, status: 'error', error: 'Сбой сети', onRefresh });

    expect(screen.getByRole('alert')).toHaveTextContent('Сбой сети');
    await user.click(screen.getByRole('button', { name: /повторить/iu }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});

describe('WeeklyForecast forecast data', () => {
  it('renders forecast days and calls onRefresh when clicking Обновить', async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();

    renderForecast({ onRefresh });

    const section = screen.getByRole('region', { name: /недельный прогноз/iu });
    expect(section).toHaveTextContent('Berlin');
    expect(section).toHaveTextContent('Ветер: km/h');
    expect(section).toHaveTextContent('Переменная облачность');
    expect(section).toHaveTextContent('Дождь');
    expect(section).toHaveTextContent('2°C / 7°C');
    expect(section).toHaveTextContent('0°C / 4°C');

    await user.click(screen.getByRole('button', { name: /обновить/iu }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  }, 10000);
});

describe('WeeklyForecast formatting', () => {
  it.each([
    [0, 'Ясно'],
    [3, 'Пасмурно'],
    [45, 'Туман'],
    [51, 'Морось'],
    [71, 'Снег'],
    [95, 'Гроза'],
    [-1, 'Погода (код -1)'],
  ])('renders condition label for daily weatherCode %i', (weatherCode, expectedLabel) => {
    renderForecast({
      forecast: {
        ...SAMPLE_FORECAST,
        daily: [{ date: '2026-12-13', weatherCode, tempMin: 1, tempMax: 5 }],
      },
    });

    expect(screen.getByRole('region', { name: /недельный прогноз/iu })).toHaveTextContent(
      expectedLabel,
    );
  });

  it('handles non-ISO dates, invalid dates, and missing date strings', () => {
    renderForecast({
      forecast: {
        ...SAMPLE_FORECAST,
        daily: [
          { date: '2026-12-15T12:00:00Z', weatherCode: 1, tempMin: 2, tempMax: 6 },
          { date: 'not-a-date', weatherCode: 1, tempMin: 1, tempMax: 3 },
          { date: '', weatherCode: 1, tempMin: 0, tempMax: 2 },
        ],
      },
    });

    const section = screen.getByRole('region', { name: /недельный прогноз/iu });
    expect(section).toHaveTextContent('not-a-date');
    expect(section).toHaveTextContent('День 3');
  });
});
