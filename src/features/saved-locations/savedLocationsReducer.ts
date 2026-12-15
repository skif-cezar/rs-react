import type { SavedLocation, Units, WeatherSummary } from '../../types/weather';

export interface AddLocationPayload {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  units: Units;
  weather?: WeatherSummary | undefined;
}

export type SavedLocationsAction =
  | { type: 'location/added'; payload: AddLocationPayload }
  | { type: 'location/removed'; payload: { id: string } }
  | { type: 'location/refreshStarted'; payload: { id: string } }
  | { type: 'location/refreshSucceeded'; payload: { id: string; weather: WeatherSummary } }
  | { type: 'location/refreshFailed'; payload: { id: string; error: string } };

const createLocation = ({ weather, ...place }: AddLocationPayload): SavedLocation => ({
  ...place,
  status: 'idle',
  ...(weather && { weather: { ...weather } }),
});

const withoutError = ({ error: _error, ...rest }: SavedLocation): SavedLocation => rest;

const updateById = (
  items: readonly SavedLocation[],
  id: string,
  update: (location: SavedLocation) => SavedLocation,
): SavedLocation[] => items.map((item) => (item.id === id ? update(item) : item));

export function savedLocationsReducer(
  state: readonly SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  switch (action.type) {
    case 'location/added':
      return state.some((item) => item.id === action.payload.id)
        ? [...state]
        : [...state, createLocation(action.payload)];
    case 'location/removed':
      return state.filter((item) => item.id !== action.payload.id);
    case 'location/refreshStarted':
      return updateById(state, action.payload.id, (item) => ({
        ...withoutError(item),
        status: 'loading',
      }));
    case 'location/refreshSucceeded':
      return updateById(state, action.payload.id, (item) => ({
        ...withoutError(item),
        status: 'success',
        weather: { ...action.payload.weather },
      }));
    case 'location/refreshFailed':
      return updateById(state, action.payload.id, (item) => ({
        ...item,
        status: 'error',
        error: action.payload.error,
      }));
    default:
      return [...state];
  }
}
