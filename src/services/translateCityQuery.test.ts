import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { translateCityQuery } from './translateCityQuery';

function mockJson(payload: unknown) {
  return {
    ok: true,
    json: () => Promise.resolve(payload),
  };
}

function setupFetchMock() {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  return fetchMock;
}

describe('translateCityQuery: query validation and formatting', () => {
  const fetchMock = setupFetchMock();

  it('sends the original query and ru|en language pair', async () => {
    fetchMock.mockResolvedValue(
      mockJson({ responseStatus: 200, responseData: { translatedText: 'Moscow' } }),
    );

    const result = await translateCityQuery('Москва', new AbortController().signal);
    const [url, options] = fetchMock.mock.calls[0];
    const parsedUrl = new URL(url);

    expect(result).toBe('Moscow');
    expect(parsedUrl.origin).toBe('https://api.mymemory.translated.net');
    expect(parsedUrl.pathname).toBe('/get');
    expect(parsedUrl.searchParams.get('q')).toBe('Москва');
    expect(parsedUrl.searchParams.get('langpair')).toBe('ru|en');
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it('trims whitespace from the original query', async () => {
    fetchMock.mockResolvedValue(
      mockJson({ responseStatus: 200, responseData: { translatedText: 'Moscow' } }),
    );

    await translateCityQuery('  Москва  ', new AbortController().signal);

    const [url] = fetchMock.mock.calls[0];
    expect(new URL(url).searchParams.get('q')).toBe('Москва');
  });

  it('returns null for an empty query without calling fetch', async () => {
    const result = await translateCityQuery('   ', new AbortController().signal);

    expect(result).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws when query exceeds 500 bytes', async () => {
    const query = 'я'.repeat(251);

    await expect(translateCityQuery(query, new AbortController().signal)).rejects.toThrow(
      '500 байт',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('translateCityQuery: response handling', () => {
  const fetchMock = setupFetchMock();

  it('throws on HTTP errors', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 503 });

    await expect(translateCityQuery('Москва', new AbortController().signal)).rejects.toThrow(
      'MyMemory HTTP error: 503',
    );
  });

  it('throws when MyMemory returns an API error', async () => {
    fetchMock.mockResolvedValue(
      mockJson({ responseStatus: 403, responseDetails: 'Translation unavailable' }),
    );

    await expect(translateCityQuery('Москва', new AbortController().signal)).rejects.toThrow(
      'Translation unavailable',
    );
  });

  it('throws when daily quota is exhausted', async () => {
    fetchMock.mockResolvedValue(
      mockJson({
        responseStatus: 200,
        quotaFinished: true,
        responseDetails: 'Quota exceeded',
        responseData: { translatedText: '' },
      }),
    );

    await expect(translateCityQuery('Москва', new AbortController().signal)).rejects.toThrow(
      'Дневная квота MyMemory исчерпана',
    );
  });

  it('returns null when translated text is empty', async () => {
    fetchMock.mockResolvedValue(
      mockJson({ responseStatus: 200, responseData: { translatedText: '   ' } }),
    );

    const result = await translateCityQuery('Москва', new AbortController().signal);
    expect(result).toBeNull();
  });
});

describe('translateCityQuery: abort signal handling', () => {
  const fetchMock = setupFetchMock();

  it('passes AbortSignal to fetch', async () => {
    const controller = new AbortController();
    fetchMock.mockResolvedValue(
      mockJson({ responseStatus: 200, responseData: { translatedText: 'Moscow' } }),
    );

    await translateCityQuery('Москва', controller.signal);

    expect(fetchMock.mock.calls[0][1].signal).toBe(controller.signal);
  });

  it('propagates aborted requests', async () => {
    const controller = new AbortController();
    controller.abort();
    fetchMock.mockRejectedValue(new DOMException('Aborted', 'AbortError'));

    await expect(translateCityQuery('Москва', controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});
