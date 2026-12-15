import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FetchWeatherResult } from '../services/weatherApi';
import { CurrentWeather } from './CurrentWeather';

type CurrentWeatherData = NonNullable<FetchWeatherResult['current']>;

const SAMPLE_CURRENT: CurrentWeatherData = {
  temperature: 14,
  weatherCode: 1,
  humidityPercent: null,
  windSpeed: 12,
  precipitationProbabilityPercent: null,
  uvIndex: null,
  fetchedAt: 1765610400000,
};

const renderWeather = (overrides: Partial<Parameters<typeof CurrentWeather>[0]> = {}) =>
  render(
    <CurrentWeather
      cityName="Berlin"
      admin1="Land Berlin"
      country="Germany"
      current={SAMPLE_CURRENT}
      temperatureUnit="°C"
      windSpeedUnit="km/h"
      {...overrides}
    />,
  );

const escapeRegExp = (value: string) => value.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');

describe('CurrentWeather — weather details', () => {
  it('renders location, temperature, condition, wind speed, and dashes for null metrics', () => {
    renderWeather();
    const section = screen.getByRole('region', { name: /текущая погода/iu });

    expect(within(section).getByRole('heading', { name: /berlin/iu })).toBeInTheDocument();
    expect(within(section).getByText(/land berlin, germany/iu)).toBeInTheDocument();
    expect(within(section).getByText(/14°c/iu)).toBeInTheDocument();
    expect(within(section).getByText(/преимущественно ясно/iu)).toBeInTheDocument();
    expect(within(section).getByText(/ветер: 12 km\/h/iu)).toBeInTheDocument();
    expect(within(section).getByText(/влажность: —/iu)).toBeInTheDocument();
    expect(within(section).getByText(/осадки: —/iu)).toBeInTheDocument();
    expect(within(section).getByText(/уф-индекс: —/iu)).toBeInTheDocument();
  });

  it('renders populated humidity, precipitation, and UV index values', () => {
    renderWeather({
      current: {
        ...SAMPLE_CURRENT,
        humidityPercent: 65,
        precipitationProbabilityPercent: 30,
        uvIndex: 4,
      },
    });
    const section = screen.getByRole('region', { name: /текущая погода/iu });

    expect(within(section).getByText(/влажность: 65%/iu)).toBeInTheDocument();
    expect(within(section).getByText(/осадки: 30%/iu)).toBeInTheDocument();
    expect(within(section).getByText(/уф-индекс: 4/iu)).toBeInTheDocument();
  });
});

describe('CurrentWeather — condition codes', () => {
  it.each([
    [0, 'Ясно'],
    [3, 'Пасмурно'],
    [45, 'Туман'],
    [51, 'Морось'],
    [71, 'Снег'],
    [95, 'Гроза'],
    [10, 'Погода (код 10)'],
  ])('renders condition label for weatherCode %i', (weatherCode, expectedLabel) => {
    renderWeather({ current: { ...SAMPLE_CURRENT, weatherCode } });
    const section = screen.getByRole('region', { name: /текущая погода/iu });

    expect(
      within(section).getByText(new RegExp(escapeRegExp(expectedLabel), 'iu')),
    ).toBeInTheDocument();
  });
});

describe('CurrentWeather — loading and error states', () => {
  it('renders loading status text when status is loading', () => {
    renderWeather({ current: null, status: 'loading' });
    const section = screen.getByRole('region', { name: /текущая погода/iu });

    expect(within(section).getByText(/загрузка текущей погоды для berlin/iu)).toBeInTheDocument();
  });

  it('renders an alert message when status is error', () => {
    renderWeather({
      current: null,
      status: 'error',
      error: 'Ошибка загрузки текущей погоды',
    });
    const section = screen.getByRole('region', { name: /текущая погода/iu });

    expect(within(section).getByRole('alert')).toHaveTextContent(
      /ошибка загрузки текущей погоды/iu,
    );
  });
});
