import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFetch } from './useFetch';

interface Payload {
  name: string;
}

const HookProbe = ({ url }: { url: string | null }) => {
  const { isLoading, data, error } = useFetch<Payload>(url);

  return createElement(
    'div',
    null,
    createElement('span', { 'data-testid': 'loading' }, String(isLoading)),
    createElement('span', { 'data-testid': 'data' }, data ? data.name : 'null'),
    createElement('span', { 'data-testid': 'error' }, error ?? 'null'),
  );
};

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useFetch success and transitions', () => {
  it('skips fetching when url is null', () => {
    render(createElement(HookProbe, { url: null }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('loading')).toHaveTextContent('false');
    expect(screen.getByTestId('data')).toHaveTextContent('null');
    expect(screen.getByTestId('error')).toHaveTextContent('null');
  });

  it('loads data and resets stale state when url changes', async () => {
    let resolveSecond!: (value: Response) => void;

    fetchMock.mockResolvedValueOnce(Response.json({ name: 'Rick' })).mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveSecond = resolve;
        }),
    );

    const { rerender } = render(createElement(HookProbe, { url: 'https://example.com/1' }));
    await waitFor(() => {
      expect(screen.getByTestId('data')).toHaveTextContent('Rick');
    });

    rerender(createElement(HookProbe, { url: 'https://example.com/2' }));
    expect(screen.getByTestId('loading')).toHaveTextContent('true');
    expect(screen.getByTestId('data')).toHaveTextContent('null');

    resolveSecond(Response.json({ name: 'Morty' }));
    await waitFor(() => {
      expect(screen.getByTestId('data')).toHaveTextContent('Morty');
    });
  });
});

describe('useFetch errors and abort', () => {
  it('maps 404 and non-404 HTTP errors', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));

    const { rerender } = render(createElement(HookProbe, { url: 'https://example.com/999' }));
    await waitFor(() => {
      expect(screen.getByTestId('error')).toHaveTextContent('Nothing found.');
    });

    rerender(createElement(HookProbe, { url: 'https://example.com/500' }));
    await waitFor(() => {
      expect(screen.getByTestId('error')).toHaveTextContent('Request failed. Reload the page.');
    });
  });

  it('handles Error instances and non-Error rejections', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Network down')).mockRejectedValueOnce('boom');

    const { rerender } = render(createElement(HookProbe, { url: 'https://example.com/err-1' }));
    await waitFor(() => {
      expect(screen.getByTestId('error')).toHaveTextContent('Network down');
    });

    rerender(createElement(HookProbe, { url: 'https://example.com/err-2' }));
    await waitFor(() => {
      expect(screen.getByTestId('error')).toHaveTextContent('Unknown error');
    });
  });

  it('ignores errors after abort on unmount', async () => {
    let rejectFetch!: (reason?: unknown) => void;
    let capturedSignal: AbortSignal | undefined;

    fetchMock.mockImplementationOnce((_input, init) => {
      capturedSignal = init?.signal ?? undefined;
      return new Promise<Response>((_resolve, reject) => {
        rejectFetch = reject;
      });
    });

    const { unmount } = render(createElement(HookProbe, { url: 'https://example.com/abort' }));
    unmount();
    expect(capturedSignal?.aborted).toBe(true);

    rejectFetch(new DOMException('Aborted', 'AbortError'));
    await Promise.resolve();
  });
});
