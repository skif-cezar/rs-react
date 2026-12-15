import { WeatherApiError } from '../services/weatherHttp';

export const getErrorMessage = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message.trim().length > 0 ? err.message : fallback;

/** Запрос отменён нами (signal) либо сервисом погоды (код `aborted`): ошибку нужно игнорировать. */
export const isAbortError = (err: unknown, signal: AbortSignal): boolean =>
  signal.aborted || (err instanceof WeatherApiError && err.code === 'aborted');
