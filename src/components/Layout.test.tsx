import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Layout } from './Layout';

const STORAGE_KEY = 'portal-theme';

const renderLayout = (initialEntries = ['/']) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<div>Catalog outlet</div>} />
          <Route path="/about" element={<div>About outlet</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

const mockMatchMedia = (matches: boolean) => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
};

beforeEach(() => {
  localStorage.clear();
  document.documentElement.style.colorScheme = '';
  mockMatchMedia(false);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Layout rendering and theme fallback', () => {
  it('renders header links, switch, and nested outlet content', () => {
    renderLayout();

    expect(screen.getByRole('link', { name: 'Portal index' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Characters' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
    expect(screen.getByText('Catalog outlet')).toBeInTheDocument();

    const toggle = screen.getByRole('switch');
    expect(toggle).not.toBeChecked();
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Light')).toBeInTheDocument();
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  it('falls back to prefers-color-scheme when localStorage has no saved value', () => {
    mockMatchMedia(true);
    renderLayout();

    const toggle = screen.getByRole('switch');
    expect(toggle).toBeChecked();
    expect(screen.getByText('Dark')).toBeInTheDocument();
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('handles storage and matchMedia errors gracefully', () => {
    mockMatchMedia(false);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage read error');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage write error');
    });

    renderLayout();

    const toggle = screen.getByRole('switch');
    expect(toggle).not.toBeChecked();
    expect(screen.getByText('Light')).toBeInTheDocument();
    expect(document.documentElement.style.colorScheme).toBe('light');
  });
});

describe('Layout theme switching', () => {
  it('reads initial theme from localStorage and toggles between dark and light', async () => {
    const user = userEvent.setup();
    localStorage.setItem(STORAGE_KEY, 'dark');
    renderLayout();

    const toggle = screen.getByRole('switch');
    expect(toggle).toBeChecked();
    expect(document.documentElement.style.colorScheme).toBe('dark');

    await user.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(screen.getByText('Light')).toBeInTheDocument();
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('light');

    await user.click(toggle);
    expect(toggle).toBeChecked();
    expect(screen.getByText('Dark')).toBeInTheDocument();
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark');
  });
});
