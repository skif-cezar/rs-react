import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { FetchWeatherResult } from '../services/weatherApi';
import { WeeklyForecast } from './WeeklyForecast';

const SAMPLE_FORECAST: FetchWeatherResult = {
  units: { units: 'metric', temperatureUnit: '°C', windSpeedUnit: 'km/h' },
  current: {
    temperature: 10,
    weatherCode: 0,
    humidityPercent: 55,
    windSpeed: 14,
    precipitationProbabilityPercent: 0,
    uvIndex: 2,
    fetchedAt: 1765610400000,
  },
  daily: [
    { date: '2026-12-13', weatherCode: 2, tempMin: 1, tempMax: 6 },
    { date: '2026-12-14', weatherCode: 71, tempMin: -3, tempMax: 1 },
  ],
};

const expectedWeekday = (dateStr: string) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('ru-RU', { weekday: 'short' });
};

describe('WeeklyForecast — daily items and empty state', () => {
  it('renders weekday, condition, and min/max temperatures in configured units', () => {
    render(<WeeklyForecast cityName="Berlin" forecast={SAMPLE_FORECAST} status="success" />);

    const section = screen.getByRole('region', { name: /недельный прогноз/iu });
    const items = within(section).getAllByRole('listitem');
    expect(items).toHaveLength(2);

    expect(
      within(items[0]).getByText(new RegExp(expectedWeekday('2026-12-13'), 'iu')),
    ).toBeInTheDocument();
    expect(within(items[0]).getByText(/переменная облачность/iu)).toBeInTheDocument();
    expect(within(items[0]).getByText(/1°c \/ 6°c/iu)).toBeInTheDocument();

    expect(
      within(items[1]).getByText(new RegExp(expectedWeekday('2026-12-14'), 'iu')),
    ).toBeInTheDocument();
    expect(within(items[1]).getByText(/снег/iu)).toBeInTheDocument();
    expect(within(items[1]).getByText(/-3°c \/ 1°c/iu)).toBeInTheDocument();
  });

  it('renders unavailable message when daily forecast is empty', () => {
    render(
      <WeeklyForecast
        cityName="Berlin"
        forecast={{ ...SAMPLE_FORECAST, daily: [] }}
        status="success"
      />,
    );

    const section = screen.getByRole('region', { name: /недельный прогноз/iu });
    expect(within(section).getByText(/недельный прогноз недоступен/iu)).toBeInTheDocument();
  });
});

describe('WeeklyForecast — loading, error, and retry', () => {
  it('renders loading indicator when status is loading', () => {
    render(<WeeklyForecast cityName="Berlin" forecast={null} status="loading" />);

    const section = screen.getByRole('region', { name: /недельный прогноз/iu });
    expect(within(section).getByText(/загрузка прогноза для berlin/iu)).toBeInTheDocument();
  });

  it('renders error alert and calls onRefresh when retry button is clicked', async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();

    render(
      <WeeklyForecast
        cityName="Berlin"
        forecast={null}
        status="error"
        error="Сбой сети"
        onRefresh={onRefresh}
      />,
    );

    const section = screen.getByRole('region', { name: /недельный прогноз/iu });
    expect(within(section).getByRole('alert')).toHaveTextContent(/сбой сети/iu);

    await user.click(within(section).getByRole('button', { name: /повторить/iu }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
