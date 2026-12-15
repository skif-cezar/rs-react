import { useCallback, useState } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { weatherApi, type WeatherApi } from '../../services/weatherApi';
import type { SavedLocation } from '../../types/weather';
import {
  savedLocationsReducer,
  type AddLocationPayload,
  type SavedLocationsAction,
} from './savedLocationsReducer';
import { cloneSavedLocations, parseSavedLocations } from './savedLocationsParser';
import { executeDetailsLoad, executeRefresh } from './savedLocationsRequests';
import { toWeatherSummary } from './toWeatherSummary';
import type { DetailsById, MapToSummary } from './types';
import { useKeyedRequests } from './useKeyedRequests';

export type { LocationDetailsState } from './types';

const DEFAULT_STORAGE_KEY = 'weather-dashboard:saved-locations';
const NO_LOCATIONS: readonly SavedLocation[] = [];

export interface UseSavedLocationsOptions {
  storageKey?: string | undefined;
  api?: WeatherApi | undefined;
  mapToSummary?: MapToSummary | undefined;
}

const omitKey = (record: DetailsById, key: string): DetailsById => {
  if (!(key in record)) return record;
  const { [key]: _removed, ...rest } = record;
  return rest;
};

/** Список локаций в localStorage и операции над ним через редьюсер. */
const useLocationsStore = (storageKey: string) => {
  const {
    value: locations,
    setValue,
    notice,
    clearNotice,
  } = useLocalStorage<SavedLocation>(
    storageKey,
    NO_LOCATIONS,
    parseSavedLocations,
    cloneSavedLocations,
  );

  const dispatch = useCallback(
    (action: SavedLocationsAction) => setValue((prev) => savedLocationsReducer(prev, action)),
    [setValue],
  );
  const addLocation = useCallback(
    (payload: AddLocationPayload) => dispatch({ type: 'location/added', payload }),
    [dispatch],
  );

  return { locations, notice, clearNotice, dispatch, addLocation };
};

export const useSavedLocations = ({
  storageKey = DEFAULT_STORAGE_KEY,
  api = weatherApi,
  mapToSummary = toWeatherSummary,
}: UseSavedLocationsOptions = {}) => {
  const { locations, notice, clearNotice, dispatch, addLocation } = useLocationsStore(storageKey);
  const [detailsById, setDetailsById] = useState<DetailsById>({});
  const deps = { api, mapToSummary, dispatch, setDetailsById };

  const { request: refreshLocation, cancel: cancelRefresh } = useKeyedRequests(
    locations,
    (target, controller) => executeRefresh(target, controller, deps),
  );
  const { request: loadLocationDetails, cancel: cancelDetails } = useKeyedRequests(
    locations,
    (target, controller) => executeDetailsLoad(target, controller, deps),
  );

  const removeLocation = useCallback(
    (id: string) => {
      cancelRefresh(id);
      cancelDetails(id);
      setDetailsById((prev) => omitKey(prev, id));
      dispatch({ type: 'location/removed', payload: { id } });
    },
    [cancelRefresh, cancelDetails, dispatch],
  );

  return {
    locations,
    notice,
    clearNotice,
    detailsById,
    addLocation,
    removeLocation,
    refreshLocation,
    loadLocationDetails,
  };
};
