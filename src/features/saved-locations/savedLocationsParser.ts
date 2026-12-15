import type {
  ParseResult,
  SavedLocation,
  Status,
  Units,
  WeatherSummary,
} from '../../types/weather';
import { isFiniteNumber, isNonEmptyString, isNumberInRange, isRecord } from '../../utils/guards';

export type SavedLocationsParser = (
  raw: string,
  fallback: readonly SavedLocation[],
) => ParseResult<SavedLocation[]>;

const VALID_UNITS: ReadonlySet<unknown> = new Set<Units>(['metric', 'imperial']);
const VALID_STATUSES: ReadonlySet<unknown> = new Set<Status>([
  'idle',
  'loading',
  'success',
  'error',
]);

export const cloneSavedLocations = (items: readonly SavedLocation[]): SavedLocation[] =>
  items.map(({ weather, ...rest }) => ({ ...rest, ...(weather && { weather: { ...weather } }) }));

export const normalizeWeather = (raw: unknown): WeatherSummary | null => {
  if (!isRecord(raw)) return null;

  const { tempC, code, fetchedAt } = raw;
  if (
    !isFiniteNumber(tempC) ||
    !isFiniteNumber(code) ||
    !isFiniteNumber(fetchedAt) ||
    fetchedAt < 0
  ) {
    return null;
  }

  return { tempC, code, fetchedAt };
};

/**
 * Проверяет запись из хранилища. Незавершённая загрузка (`loading`) после перезагрузки
 * страницы превращается в `idle`, а `error` сохраняется только у записей со статусом `error`.
 */
export const normalizeSavedLocation = (raw: unknown): SavedLocation | null => {
  if (!isRecord(raw)) return null;

  const { id, name, latitude, longitude, units, weather, status, error } = raw;
  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(name) ||
    !isNumberInRange(latitude, -90, 90) ||
    !isNumberInRange(longitude, -180, 180) ||
    !VALID_UNITS.has(units) ||
    !VALID_STATUSES.has(status)
  ) {
    return null;
  }

  const normalizedWeather = weather === undefined ? undefined : normalizeWeather(weather);
  if (normalizedWeather === null) return null;
  if (error !== undefined && typeof error !== 'string') return null;

  return {
    id,
    name,
    latitude,
    longitude,
    units: units as Units,
    status: status === 'loading' ? 'idle' : (status as Status),
    ...(normalizedWeather && { weather: normalizedWeather }),
    ...(status === 'error' && error !== undefined && { error }),
  };
};

export const parseSavedLocations: SavedLocationsParser = (raw, fallback) => {
  let root: unknown;
  try {
    root = JSON.parse(raw);
  } catch {
    root = null;
  }

  if (!Array.isArray(root)) {
    return { value: cloneSavedLocations(fallback), skippedCount: 0, corruptedRoot: true };
  }

  const value: SavedLocation[] = [];
  for (const entry of root) {
    const location = normalizeSavedLocation(entry);
    if (location) value.push(location);
  }

  return { value, skippedCount: root.length - value.length, corruptedRoot: false };
};
