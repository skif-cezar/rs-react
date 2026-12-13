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
  readonly status?: number;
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

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const toNullableFiniteNumber = (value: unknown): number | null =>
  isFiniteNumber(value) ? value : null;

export const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const classifyHttpStatus = (status: number): WeatherApiErrorCode => {
  if (status === 429) return 'rate_limit';
  if (status >= 400 && status < 500) return 'bad_request';
  if (status >= 500) return 'server_error';
  return 'http_error';
};

const parseErrorReason = async (response: Response): Promise<string | undefined> => {
  try {
    const data: unknown = await response.json();
    if (isRecord(data) && typeof data.reason === 'string' && data.reason.trim().length > 0) {
      return data.reason.trim();
    }
  } catch {
    return undefined;
  }
  return undefined;
};

const throwTransportError = (
  err: unknown,
  externalSignal: AbortSignal | undefined,
  internalSignal: AbortSignal | undefined,
  timedOut: boolean,
): never => {
  if (externalSignal?.aborted) {
    throw new WeatherApiError('aborted', 'Запрос отменён.', { cause: err });
  }
  if (timedOut || internalSignal?.aborted) {
    throw new WeatherApiError('timeout', 'Превышено время ожидания ответа от сервера.', {
      cause: err,
    });
  }
  throw new WeatherApiError('network', 'Ошибка сети при обращении к сервису погоды.', {
    cause: err,
  });
};

const readResponseBodyJson = async (
  response: Response,
  externalSignal: AbortSignal | undefined,
  internalSignal: AbortSignal,
  timedOut: boolean,
): Promise<unknown> => {
  if (externalSignal?.aborted || internalSignal.aborted || timedOut) {
    throwTransportError(
      new DOMException('Aborted', 'AbortError'),
      externalSignal,
      internalSignal,
      timedOut,
    );
  }

  try {
    return await response.json();
  } catch (err: unknown) {
    if (externalSignal?.aborted || internalSignal.aborted || timedOut) {
      throwTransportError(err, externalSignal, internalSignal, timedOut);
    }
    throw new WeatherApiError('invalid_response', 'Некорректный JSON в ответе сервиса погоды.', {
      cause: err,
    });
  }
};

export const fetchJson = async (
  url: string,
  fetchFn: typeof fetch,
  signal: AbortSignal | undefined,
  timeoutMs: number,
): Promise<unknown> => {
  if (signal?.aborted) {
    throw new WeatherApiError('aborted', 'Запрос отменён.');
  }

  const controller = new AbortController();
  let timedOut = false;
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  const timerId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchFn(url, { signal: controller.signal });
    if (!response.ok) {
      const reason = await parseErrorReason(response);
      throw new WeatherApiError(
        classifyHttpStatus(response.status),
        reason ?? `Сервис погоды вернул ошибку (HTTP ${response.status}).`,
        { status: response.status },
      );
    }
    return await readResponseBodyJson(response, signal, controller.signal, timedOut);
  } catch (err: unknown) {
    if (err instanceof WeatherApiError) throw err;
    throwTransportError(err, signal, controller.signal, timedOut);
  } finally {
    clearTimeout(timerId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
};
