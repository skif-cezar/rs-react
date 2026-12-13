import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { weatherApi } from '../services/weatherApi';
import { App } from '../App';
import { SAVED_LOCATIONS_STORAGE_KEY } from '../features/saved-locations/useSavedLocations';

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
    units: {
      units: 'imperial',
      temperatureUnit: '°F',
      windSpeedUnit: 'mph',
    },
  };
}

function mockWeatherApis(responses: WeatherResponse[]) {
  vi.spyOn(weatherApi, 'searchCity').mockResolvedValue({ cities: [NEW_YORK_CITY] });

  const spy = vi.spyOn(weatherApi, 'fetchWeatherByCoords');
  for (const response of responses) {
    spy.mockResolvedValueOnce(response);
  }
  return spy;
}

function readSavedLocations(): StoredLocationRecord[] {
  const raw: unknown = JSON.parse(localStorage.getItem(SAVED_LOCATIONS_STORAGE_KEY) ?? '[]');
  if (!Array.isArray(raw)) {
    throw new TypeError('Сохранённые локации должны быть массивом');
  }
  return raw.filter(
    (item): item is StoredLocationRecord => typeof item === 'object' && item !== null,
  );
}

async function searchAndSaveNewYork(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /°F \(imperial\)/iu }));
  await user.type(screen.getByRole('searchbox'), 'New York');
  await user.click(screen.getByRole('button', { name: /^Найти$/iu }));
  await user.click(await screen.findByRole('button', { name: /New York/iu }));

  // Дожидаемся загруженного прогноза до нажатия «Сохранить город»
  await screen.findByText(/68°F/u);

  const saveButton = await screen.findByRole('button', { name: 'Сохранить город' });
  await user.click(saveButton);
  expect(saveButton).toBeDisabled();
  expect(saveButton).toHaveTextContent('Город сохранён');
}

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

    const stored = readSavedLocations();
    expect(stored[0]?.units).toBe('imperial');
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

    await waitFor(() => {
      expect(within(card).getByText(/72°F/u)).toBeInTheDocument();
    });
    expect(fetchByCoordsSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ latitude: 40.7128, longitude: -74.006, units: 'imperial' }),
    );

    await user.click(within(card).getByRole('button', { name: 'Удалить' }));
    expect(
      screen.queryByRole('article', { name: /Сохранённая локация: New York/iu }),
    ).not.toBeInTheDocument();
  });
});
