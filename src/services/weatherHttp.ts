import { isNonEmptyString, isRecord } from '../utils/guards';

export type WeatherApiErrorCode =
  | 'aborted'
  | 'timeout'
  | 'network'
  | 'bad_request'
  | 'rate_limit'
  | 'server_error'
  | 'http_error'
  | 'invalid_response';

export class WeatherApiError extends Error {
  readonly code: WeatherApiErrorCode;
  readonly status?: number | undefined;
  readonly cause?: unknown;

  constructor(
    code: WeatherApiErrorCode,
    message: string,
    options?: { status?: number; cause?: unknown },
  ) {
    super(message);
    this.name = 'WeatherApiError';
    this.code = code;
    this.status = options?.status;
    this.cause = options?.cause;
  }
}

/** Общие зависимости HTTP-запросов к сервисам open-meteo. */
export interface HttpConfig {
  fetchFn: typeof fetch;
  timeoutMs: number;
}

interface AbortContext {
  /** Сигнал вызывающего кода (отмена пользователем). */
  external: AbortSignal | undefined;
  /** Внутренний сигнал: срабатывает по таймауту или вслед за external. */
  internal: AbortSignal;
}

const classifyHttpStatus = (status: number): WeatherApiErrorCode => {
  if (status === 429) return 'rate_limit';
  if (status >= 400 && status < 500) return 'bad_request';
  if (status >= 500) return 'server_error';
  return 'http_error';
};

const isInterrupted = ({ external, internal }: AbortContext): boolean =>
  Boolean(external?.aborted) || internal.aborted;

/** Внешняя отмена имеет приоритет: внутренний сигнал без неё означает таймаут. */
const toTransportError = (err: unknown, { external, internal }: AbortContext): WeatherApiError => {
  if (external?.aborted) return new WeatherApiError('aborted', 'Запрос отменён.', { cause: err });
  if (internal.aborted) {
    return new WeatherApiError('timeout', 'Превышено время ожидания ответа от сервера.', {
      cause: err,
    });
  }
  return new WeatherApiError('network', 'Ошибка сети при обращении к сервису погоды.', {
    cause: err,
  });
};

const readErrorReason = async (response: Response): Promise<string | undefined> => {
  try {
    const data: unknown = await response.json();
    if (isRecord(data) && isNonEmptyString(data.reason)) return data.reason.trim();
  } catch {
    // Тело ошибки не JSON — используем сообщение по умолчанию.
  }
  return undefined;
};

const buildHttpError = async (response: Response): Promise<WeatherApiError> => {
  const reason = await readErrorReason(response);
  return new WeatherApiError(
    classifyHttpStatus(response.status),
    reason ?? `Сервис погоды вернул ошибку (HTTP ${response.status}).`,
    { status: response.status },
  );
};

const readJsonBody = async (response: Response, context: AbortContext): Promise<unknown> => {
  if (isInterrupted(context)) {
    throw toTransportError(new DOMException('Aborted', 'AbortError'), context);
  }
  try {
    return await response.json();
  } catch (err: unknown) {
    if (isInterrupted(context)) throw toTransportError(err, context);
    throw new WeatherApiError('invalid_response', 'Некорректный JSON в ответе сервиса погоды.', {
      cause: err,
    });
  }
};

export const fetchJson = async (
  url: string,
  { fetchFn, timeoutMs }: HttpConfig,
  signal?: AbortSignal,
): Promise<unknown> => {
  if (signal?.aborted) throw new WeatherApiError('aborted', 'Запрос отменён.');

  const controller = new AbortController();
  const context: AbortContext = { external: signal, internal: controller.signal };
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(url, { signal: controller.signal });
    if (!response.ok) throw await buildHttpError(response);
    return await readJsonBody(response, context);
  } catch (err: unknown) {
    throw err instanceof WeatherApiError ? err : toTransportError(err, context);
  } finally {
    clearTimeout(timerId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
};
