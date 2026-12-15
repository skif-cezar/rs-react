import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { weatherApi } from '../services/weatherApi';
import { App } from '../App';

type WeatherResponse = Awaited<ReturnType<typeof weatherApi.fetchWeatherByCoords>>;

interface StoredLocationRecord {
  units?: unknown;
}

const NEW_YORK_CITY = {
  id: 5128581,
  name: 'New York',
  admin1: 'New York',
  country: 'United States',
  latitude: 40.7128,
  longitude: -74.006,
};

function makeImperialWeather(temperature: number, fetchedAt: number): WeatherResponse {
  return {
    current: {
      temperature,
      windSpeed: temperature === 68 ? 10 : 12,
      weatherCode: temperature === 68 ? 1 : 0,
      humidityPercent: 50,
      precipitationProbabilityPercent: 0,
      uvIndex: 1,
      fetchedAt,
    },
    daily: [],
    units: { units: 'imperial', temperatureUnit: '°F', windSpeedUnit: 'mph' },
  };
}

function makeDetailedWeather(fetchedAt: number): WeatherResponse {
  return {
    current: {
      temperature: 68,
      windSpeed: 15,
      weatherCode: 1,
      humidityPercent: 64,
      precipitationProbabilityPercent: 35,
      uvIndex: 4,
      fetchedAt,
    },
    daily: [],
    units: { units: 'imperial', temperatureUnit: '°F', windSpeedUnit: 'mph' },
  };
}

function mockWeatherApis(responses: WeatherResponse[]) {
  vi.spyOn(weatherApi, 'searchCity').mockResolvedValue({ cities: [NEW_YORK_CITY] });
  const spy = vi.spyOn(weatherApi, 'fetchWeatherByCoords');
  for (const response of responses) spy.mockResolvedValueOnce(response);
  return spy;
}

function readSavedLocations(): StoredLocationRecord[] {
  for (const key of Object.keys(localStorage)) {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (Array.isArray(raw)) {
      return raw.filter(
        (item): item is StoredLocationRecord => typeof item === 'object' && item !== null,
      );
    }
  }
  return [];
}

async function searchAndSaveNewYork(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /°F \(imperial\)/iu }));
  await user.type(screen.getByRole('searchbox'), 'New York');
  await user.click(screen.getByRole('button', { name: /^Найти$/iu }));
  await user.click(await screen.findByRole('button', { name: /New York/iu }));
  await screen.findByText(/68°F/u);
  const saveButton = await screen.findByRole('button', { name: 'Сохранить город' });
  await user.click(saveButton);
  expect(saveButton).toBeDisabled();
  expect(saveButton).toHaveTextContent('Город сохранён');
}

const runDetailsLifecycleTest = async () => {
  const user = userEvent.setup();
  let resolveDetails!: (value: WeatherResponse) => void;
  const deferredDetails = new Promise<WeatherResponse>((resolve) => {
    resolveDetails = resolve;
  });

  vi.spyOn(weatherApi, 'searchCity').mockResolvedValue({ cities: [NEW_YORK_CITY] });
  const fetchByCoordsSpy = vi
    .spyOn(weatherApi, 'fetchWeatherByCoords')
    .mockResolvedValueOnce(makeImperialWeather(68, 1797163200))
    .mockReturnValueOnce(deferredDetails)
    .mockRejectedValueOnce(new Error('Сбой загрузки показателей'));

  render(<App showDebugErrorTrigger={false} />);
  await searchAndSaveNewYork(user);
  expect(fetchByCoordsSpy).toHaveBeenCalledTimes(1);

  const card = screen.getByRole('article', { name: /Сохранённая локация: New York/iu });
  const toggleButton = within(card).getByRole('button', { name: 'Подробнее' });
  expect(toggleButton).toHaveAttribute('aria-expanded', 'false');

  await user.click(toggleButton);
  expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
  expect(fetchByCoordsSpy).toHaveBeenCalledTimes(2);
  expect(within(card).getByText('Загрузка показателей...')).toBeInTheDocument();

  resolveDetails(makeDetailedWeather(1797163200));

  await waitFor(() => expect(within(card).getByText('64%')).toBeInTheDocument());
  expect(within(card).getByText('15 mph')).toBeInTheDocument();
  expect(within(card).getByText('35%')).toBeInTheDocument();
  expect(within(card).getByText('4')).toBeInTheDocument();

  await user.click(within(card).getByRole('button', { name: 'Скрыть показатели' }));
  await user.click(within(card).getByRole('button', { name: 'Подробнее' }));
  await waitFor(() =>
    expect(within(card).getByRole('alert')).toHaveTextContent('Сбой загрузки показателей'),
  );
};

describe('SavedLocations integration in App', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('сохраняет город с выбранными единицами измерения (°F)', async () => {
    const user = userEvent.setup();
    mockWeatherApis([makeImperialWeather(68, 1797163200)]);
    render(<App showDebugErrorTrigger={false} />);
    await searchAndSaveNewYork(user);
    const card = screen.getByRole('article', { name: /Сохранённая локация: New York/iu });
    expect(within(card).getByText(/\(°F\)/u)).toBeInTheDocument();
    expect(within(card).getByText(/68°F/u)).toBeInTheDocument();
    expect(readSavedLocations()[0]?.units).toBe('imperial');
  });

  it('обновляет карточку с сохранёнными единицами и удаляет её', async () => {
    const user = userEvent.setup();
    const fetchByCoordsSpy = mockWeatherApis([
      makeImperialWeather(68, 1797163200),
      makeImperialWeather(72, 1797166800),
    ]);
    render(<App showDebugErrorTrigger={false} />);
    await searchAndSaveNewYork(user);
    const card = screen.getByRole('article', { name: /Сохранённая локация: New York/iu });
    await user.click(within(card).getByRole('button', { name: 'Обновить' }));
    await waitFor(() => expect(within(card).getByText(/72°F/u)).toBeInTheDocument());
    expect(fetchByCoordsSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ latitude: 40.7128, longitude: -74.006, units: 'imperial' }),
    );
    await user.click(within(card).getByRole('button', { name: 'Удалить' }));
    expect(
      screen.queryByRole('article', { name: /Сохранённая локация: New York/iu }),
    ).not.toBeInTheDocument();
  });

  it(
    'не запрашивает детали до раскрытия, а после раскрытия показывает показатели, загрузку и ошибку',
    runDetailsLifecycleTest,
  );
});
