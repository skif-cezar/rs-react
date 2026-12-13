import type {
  SavedLocation,
  Units,
  Status,
  WeatherSummary,
  ParseResult,
} from '../../types/weather';

export type SavedLocationsParser = (
  raw: string,
  fallback: readonly SavedLocation[],
) => ParseResult<SavedLocation[]>;

const VALID_UNITS: ReadonlySet<Units> = new Set(['metric', 'imperial']);
const VALID_STATUSES: ReadonlySet<Status> = new Set(['idle', 'loading', 'success', 'error']);

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const isNonEmptyString = (value: unknown): value is string => {
  return typeof value === 'string' && value.trim().length > 0;
};

const isValidLatitude = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isFinite(value) && value >= -90 && value <= 90;
};

const isValidLongitude = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isFinite(value) && value >= -180 && value <= 180;
};

const isUnits = (value: unknown): value is Units => {
  return typeof value === 'string' && VALID_UNITS.has(value as Units);
};

const isStatus = (value: unknown): value is Status => {
  return typeof value === 'string' && VALID_STATUSES.has(value as Status);
};

const cloneWeather = (weather: WeatherSummary): WeatherSummary => {
  return {
    tempC: weather.tempC,
    code: weather.code,
    fetchedAt: weather.fetchedAt,
  };
};

const cloneSavedLocation = (location: SavedLocation): SavedLocation => {
  const copy: SavedLocation = {
    id: location.id,
    name: location.name,
    latitude: location.latitude,
    longitude: location.longitude,
    units: location.units,
    status: location.status,
  };

  if (location.weather !== undefined) {
    copy.weather = cloneWeather(location.weather);
  }

  if (location.error !== undefined) {
    copy.error = location.error;
  }

  return copy;
};

export const cloneSavedLocations = (items: readonly SavedLocation[]): SavedLocation[] => {
  return items.map((item) => cloneSavedLocation(item));
};

export const normalizeWeather = (raw: unknown): WeatherSummary | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const { tempC, code, fetchedAt } = raw;

  if (
    typeof tempC !== 'number' ||
    !Number.isFinite(tempC) ||
    typeof code !== 'number' ||
    !Number.isFinite(code) ||
    typeof fetchedAt !== 'number' ||
    !Number.isFinite(fetchedAt) ||
    fetchedAt < 0
  ) {
    return null;
  }

  return { tempC, code, fetchedAt };
};

const normalizeLocationExtras = (
  weather: unknown,
  error: unknown,
  status: Status,
): { weather?: WeatherSummary; error?: string } | null => {
  let normalizedWeather: WeatherSummary | undefined;
  if (weather !== undefined) {
    const parsedWeather = normalizeWeather(weather);
    if (!parsedWeather) {
      return null;
    }
    normalizedWeather = parsedWeather;
  }

  let normalizedError: string | undefined;
  if (error !== undefined) {
    if (typeof error !== 'string') {
      return null;
    }
    if (status === 'error') {
      normalizedError = error;
    }
  }

  return { weather: normalizedWeather, error: normalizedError };
};

export const normalizeSavedLocation = (raw: unknown): SavedLocation | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const { id, name, latitude, longitude, units, weather, status, error } = raw;

  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(name) ||
    !isValidLatitude(latitude) ||
    !isValidLongitude(longitude) ||
    !isUnits(units) ||
    !isStatus(status)
  ) {
    return null;
  }

  const extras = normalizeLocationExtras(weather, error, status);
  if (!extras) {
    return null;
  }

  const location: SavedLocation = {
    id,
    name,
    latitude,
    longitude,
    units,
    status: status === 'loading' ? 'idle' : status,
  };

  if (extras.weather !== undefined) {
    location.weather = extras.weather;
  }
  if (extras.error !== undefined) {
    location.error = extras.error;
  }

  return location;
};

export const parseSavedLocations: SavedLocationsParser = (raw, fallback) => {
  let parsedRoot: unknown;

  try {
    parsedRoot = JSON.parse(raw);
  } catch {
    return {
      value: cloneSavedLocations(fallback),
      skippedCount: 0,
      corruptedRoot: true,
    };
  }

  if (!Array.isArray(parsedRoot)) {
    return {
      value: cloneSavedLocations(fallback),
      skippedCount: 0,
      corruptedRoot: true,
    };
  }

  const value: SavedLocation[] = [];
  let skippedCount = 0;

  for (const entry of parsedRoot) {
    const normalized = normalizeSavedLocation(entry);
    if (normalized) {
      value.push(normalized);
    } else {
      skippedCount += 1;
    }
  }

  return { value, skippedCount, corruptedRoot: false };
};
