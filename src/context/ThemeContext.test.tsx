import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from './ThemeContext';

const ThemeConsumer = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div>
      <span data-testid="current-theme">{theme}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle theme
      </button>
    </div>
  );
};

const renderThemeProvider = () =>
  render(
    <ThemeProvider>
      <ThemeConsumer />
    </ThemeProvider>,
  );

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  vi.restoreAllMocks();
});

const testSavedThemeOverridesSystem = () => {
  localStorage.setItem('theme', 'dark');

  const matchMediaSpy = vi.spyOn(window, 'matchMedia');

  renderThemeProvider();

  expect(screen.getByTestId('current-theme')).toHaveTextContent('dark');
  expect(matchMediaSpy).not.toHaveBeenCalled();
};

const testUsesSystemTheme = () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({
    matches: true,
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });

  renderThemeProvider();

  expect(screen.getByTestId('current-theme')).toHaveTextContent('dark');
  expect(window.matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
};

const testToggleChangesTheme = () => {
  renderThemeProvider();

  expect(screen.getByTestId('current-theme')).toHaveTextContent('light');

  fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));

  expect(screen.getByTestId('current-theme')).toHaveTextContent('dark');
};

const testSavesThemeToLocalStorage = () => {
  renderThemeProvider();

  fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));

  expect(localStorage.getItem('theme')).toBe('dark');
};

const testUpdatesHtmlDataTheme = () => {
  renderThemeProvider();

  expect(document.documentElement).toHaveAttribute('data-theme', 'light');

  fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));

  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
};

describe('ThemeContext', () => {
  it('использует сохранённую тему вместо системной', testSavedThemeOverridesSystem);

  it('использует системную тему, если сохранённая отсутствует', testUsesSystemTheme);

  it('переключает тему при вызове toggleTheme', testToggleChangesTheme);

  it('сохраняет новую тему в localStorage', testSavesThemeToLocalStorage);

  it('обновляет data-theme на HTML при изменении темы', testUpdatesHtmlDataTheme);
});
