import { useCallback, useEffect, useRef, useState } from 'react';
import type { SavedLocation, Units } from '../../types/weather';
import {
  weatherApi,
  WeatherApiError,
  type FetchWeatherResult,
  type WeatherApi,
} from '../../services/weatherApi';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { savedLocationsReducer, type AddLocationPayload } from './savedLocationsReducer';
import { parseSavedLocations } from './savedLocationsParser';
import { toWeatherSummary } from './toWeatherSummary';

export const SAVED_LOCATIONS_STORAGE_KEY = 'weather_app:saved_locations:v1';

export interface UseSavedLocationsOptions {
  storageKey?: string;
  api?: WeatherApi;
  mapToSummary?: (result: FetchWeatherResult) => ReturnType<typeof toWeatherSummary>;
}

export interface UseSavedLocationsResult {
  locations: SavedLocation[];
  notice: ReturnType<typeof useLocalStorage<SavedLocation>>['notice'];
  clearNotice: () => void;
  addLocation: (payload: AddLocationPayload) => void;
  removeLocation: (id: string) => void;
  refreshLocation: (id: string) => void;
}

type SavedLocationsAction = Parameters<typeof savedLocationsReducer>[1];
type SetSavedLocations = ReturnType<typeof useLocalStorage<SavedLocation>>['setValue'];
type RefreshTriggersById = Record<string, number>;

const getErrorMessage = (err: unknown): string => {
  if (err instanceof WeatherApiError) return err.message;
  if (err instanceof Error && err.message.trim().length > 0) return err.message;
  return 'Не удалось обновить данные о погоде.';
};

const abortControllerForId = (controllers: Map<string, AbortController>, id: string): void => {
  const existing = controllers.get(id);
  if (existing) {
    existing.abort();
    controllers.delete(id);
  }
};

const abortAllControllers = (controllers: Map<string, AbortController>): void => {
  for (const controller of controllers.values()) controller.abort();
  controllers.clear();
};

const handleRefreshError = (
  err: unknown,
  controller: AbortController,
  id: string,
  applyAction: (action: SavedLocationsAction) => void,
): void => {
  if (controller.signal.aborted) return;
  if (err instanceof WeatherApiError && err.code === 'aborted') return;
  applyAction({ type: 'location/refreshFailed', payload: { id, error: getErrorMessage(err) } });
};

const executeRefresh = async (
  target: SavedLocation,
  controller: AbortController,
  api: WeatherApi,
  mapToSummary: NonNullable<UseSavedLocationsOptions['mapToSummary']>,
  applyAction: (action: SavedLocationsAction) => void,
  controllers: Map<string, AbortController>,
): Promise<void> => {
  applyAction({ type: 'location/refreshStarted', payload: { id: target.id } });
  try {
    const result = await api.fetchWeatherByCoords({
      latitude: target.latitude,
      longitude: target.longitude,
      units: target.units as Units,
      signal: controller.signal,
    });
    if (controller.signal.aborted) return;
    applyAction({
      type: 'location/refreshSucceeded',
      payload: { id: target.id, weather: mapToSummary(result) },
    });
  } catch (err: unknown) {
    handleRefreshError(err, controller, target.id, applyAction);
  } finally {
    if (controllers.get(target.id) === controller) controllers.delete(target.id);
  }
};

const startLocationRefresh = (
  id: string,
  locations: readonly SavedLocation[],
  controllers: Map<string, AbortController>,
  api: WeatherApi,
  mapToSummary: NonNullable<UseSavedLocationsOptions['mapToSummary']>,
  applyAction: (action: SavedLocationsAction) => void,
): void => {
  const target = locations.find((item) => item.id === id);
  if (!target) return;
  abortControllerForId(controllers, id);
  const controller = new AbortController();
  controllers.set(id, controller);
  void executeRefresh(target, controller, api, mapToSummary, applyAction, controllers);
};

const syncRefreshTriggers = (
  triggers: RefreshTriggersById,
  prevTriggers: RefreshTriggersById,
  locations: readonly SavedLocation[],
  controllers: Map<string, AbortController>,
  api: WeatherApi,
  mapToSummary: NonNullable<UseSavedLocationsOptions['mapToSummary']>,
  applyAction: (action: SavedLocationsAction) => void,
): void => {
  for (const [id, seq] of Object.entries(triggers)) {
    if (prevTriggers[id] === seq) continue;
    prevTriggers[id] = seq;
    startLocationRefresh(id, locations, controllers, api, mapToSummary, applyAction);
  }
};

const useRefreshEffect = (
  triggers: RefreshTriggersById,
  locationsRef: { current: SavedLocation[] },
  controllersRef: { current: Map<string, AbortController> },
  api: WeatherApi,
  mapToSummary: NonNullable<UseSavedLocationsOptions['mapToSummary']>,
  applyAction: (action: SavedLocationsAction) => void,
) => {
  const prevTriggersRef = useRef<RefreshTriggersById>({});
  useEffect(() => {
    syncRefreshTriggers(
      triggers,
      prevTriggersRef.current,
      locationsRef.current,
      controllersRef.current,
      api,
      mapToSummary,
      applyAction,
    );
  }, [triggers, locationsRef, controllersRef, api, mapToSummary, applyAction]);
};

const useLocationActions = (
  locations: SavedLocation[],
  setLocations: SetSavedLocations,
  api: WeatherApi,
  mapToSummary: NonNullable<UseSavedLocationsOptions['mapToSummary']>,
) => {
  const [triggers, setTriggers] = useState<RefreshTriggersById>({});
  const locationsRef = useRef<SavedLocation[]>([]);
  const controllersRef = useRef(new Map<string, AbortController>());
  useEffect(() => {
    locationsRef.current = Array.isArray(locations) ? locations : [];
  }, [locations]);
  useEffect(() => {
    const controllers = controllersRef.current;
    return () => abortAllControllers(controllers);
  }, []);

  const applyAction = useCallback(
    (action: SavedLocationsAction) =>
      setLocations((prev: SavedLocation[]) => savedLocationsReducer(prev ?? [], action)),
    [setLocations],
  );
  const addLocation = useCallback(
    (payload: AddLocationPayload) => applyAction({ type: 'location/added', payload }),
    [applyAction],
  );
  const removeLocation = useCallback(
    (id: string) => {
      abortControllerForId(controllersRef.current, id);
      applyAction({ type: 'location/removed', payload: { id } });
    },
    [applyAction],
  );
  const refreshLocation = useCallback(
    (id: string) => setTriggers((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 })),
    [],
  );
  useRefreshEffect(triggers, locationsRef, controllersRef, api, mapToSummary, applyAction);

  return { addLocation, removeLocation, refreshLocation };
};

export const useSavedLocations = (
  options: UseSavedLocationsOptions = {},
): UseSavedLocationsResult => {
  const storageKey = options.storageKey ?? SAVED_LOCATIONS_STORAGE_KEY;
  const api = options.api ?? weatherApi;
  const mapToSummary = options.mapToSummary ?? toWeatherSummary;
  const {
    value: locations,
    setValue: setLocations,
    notice,
    clearNotice,
  } = useLocalStorage<SavedLocation>(storageKey, [], parseSavedLocations);
  const actions = useLocationActions(locations, setLocations, api, mapToSummary);

  return { locations, notice, clearNotice, ...actions };
};
