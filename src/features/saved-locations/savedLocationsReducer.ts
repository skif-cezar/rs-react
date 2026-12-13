import type { SavedLocation, Units, WeatherSummary } from '../../types/weather';

export interface AddLocationPayload {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  units: Units;
  weather?: WeatherSummary;
}

export interface RefreshLocationSuccessPayload {
  id: string;
  weather: WeatherSummary;
}

export interface RefreshLocationErrorPayload {
  id: string;
  error: string;
}

export type SavedLocationsAction =
  | { type: 'location/added'; payload: AddLocationPayload }
  | { type: 'location/removed'; payload: { id: string } }
  | { type: 'location/refreshStarted'; payload: { id: string } }
  | { type: 'location/refreshSucceeded'; payload: RefreshLocationSuccessPayload }
  | { type: 'location/refreshFailed'; payload: RefreshLocationErrorPayload };

function cloneWeatherSummary(weather: WeatherSummary): WeatherSummary {
  return { tempC: weather.tempC, code: weather.code, fetchedAt: weather.fetchedAt };
}

function createInitialLocation(payload: AddLocationPayload): SavedLocation {
  const location: SavedLocation = {
    id: payload.id,
    name: payload.name,
    latitude: payload.latitude,
    longitude: payload.longitude,
    units: payload.units,
    status: 'idle',
  };

  if (payload.weather) {
    location.weather = cloneWeatherSummary(payload.weather);
  }

  return location;
}

function clearLocationError(location: SavedLocation): SavedLocation {
  const updated: SavedLocation = { ...location };
  delete updated.error;
  return updated;
}

function updateLocationById(
  items: readonly SavedLocation[],
  id: string,
  updater: (location: SavedLocation) => SavedLocation,
): SavedLocation[] {
  let changed = false;
  const next = items.map((item) => {
    if (item.id !== id) return item;
    changed = true;
    return updater(item);
  });
  return changed ? next : [...items];
}

function applyLocationAction(
  state: readonly SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  switch (action.type) {
    case 'location/added': {
      if (state.some((item) => item.id === action.payload.id)) return [...state];
      return [...state, createInitialLocation(action.payload)];
    }
    case 'location/removed':
      return state.filter((item) => item.id !== action.payload.id);
    case 'location/refreshStarted':
      return updateLocationById(state, action.payload.id, (item) => ({
        ...clearLocationError(item),
        status: 'loading',
      }));
    case 'location/refreshSucceeded': {
      const nextWeather = cloneWeatherSummary(action.payload.weather);
      return updateLocationById(state, action.payload.id, (item) => ({
        ...clearLocationError(item),
        status: 'success',
        weather: nextWeather,
      }));
    }
    case 'location/refreshFailed':
      return updateLocationById(state, action.payload.id, (item) => ({
        ...item,
        status: 'error',
        error: action.payload.error,
      }));
    default:
      return [...state];
  }
}

export function savedLocationsReducer(
  state: readonly SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  return applyLocationAction(state, action);
}
