import type { Dispatch, SetStateAction } from 'react';
import type { FetchWeatherResult, WeatherApi } from '../../services/weatherApi';
import type { SavedLocation } from '../../types/weather';
import { getErrorMessage, isAbortError } from '../../utils/errors';
import type { SavedLocationsAction } from './savedLocationsReducer';
import type { DetailsById, LocationDetailsState, MapToSummary } from './types';

export interface RequestDeps {
  api: WeatherApi;
  mapToSummary: MapToSummary;
  dispatch: (action: SavedLocationsAction) => void;
  setDetailsById: Dispatch<SetStateAction<DetailsById>>;
}

const fetchLocationWeather = (
  { latitude, longitude, units }: SavedLocation,
  { signal }: AbortController,
  api: WeatherApi,
): Promise<FetchWeatherResult> => api.fetchWeatherByCoords({ latitude, longitude, units, signal });

/** Свежий ответ всегда обновляет краткую сводку карточки (в localStorage идёт только она). */
const saveSummary = (id: string, result: FetchWeatherResult, deps: RequestDeps): void =>
  deps.dispatch({
    type: 'location/refreshSucceeded',
    payload: { id, weather: deps.mapToSummary(result) },
  });

/** Обновляет сводку локации; уже загруженные подробности синхронизирует со свежим ответом. */
export const executeRefresh = async (
  target: SavedLocation,
  controller: AbortController,
  deps: RequestDeps,
): Promise<void> => {
  const { id } = target;
  deps.dispatch({ type: 'location/refreshStarted', payload: { id } });

  try {
    const result = await fetchLocationWeather(target, controller, deps.api);
    if (controller.signal.aborted) return;
    deps.setDetailsById((prev) =>
      prev[id] ? { ...prev, [id]: { data: result, status: 'success' } } : prev,
    );
    saveSummary(id, result, deps);
  } catch (err: unknown) {
    if (isAbortError(err, controller.signal)) return;
    deps.dispatch({
      type: 'location/refreshFailed',
      payload: { id, error: getErrorMessage(err, 'Не удалось обновить погоду.') },
    });
  }
};

/** Загружает подробные показатели в память (влажность, ветер и т. д. не пишутся в localStorage). */
export const executeDetailsLoad = async (
  target: SavedLocation,
  controller: AbortController,
  deps: RequestDeps,
): Promise<void> => {
  const { id } = target;
  const patch = (build: (prev: LocationDetailsState | undefined) => LocationDetailsState): void =>
    deps.setDetailsById((prev) => ({ ...prev, [id]: build(prev[id]) }));

  patch((prev) => ({ data: prev?.data, status: 'loading' }));

  try {
    const result = await fetchLocationWeather(target, controller, deps.api);
    if (controller.signal.aborted) return;
    patch(() => ({ data: result, status: 'success' }));
    saveSummary(id, result, deps);
  } catch (err: unknown) {
    if (isAbortError(err, controller.signal)) return;
    patch((prev) => ({
      data: prev?.data,
      status: 'error',
      error: getErrorMessage(err, 'Не удалось загрузить показатели.'),
    }));
  }
};
