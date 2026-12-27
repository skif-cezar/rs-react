import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext';
import { ThemeToggle } from './ThemeToggle';

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe('ThemeToggle', () => {
  it('отображает выключенный переключатель для светлой темы', () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    const themeSwitch = screen.getByRole('switch', {
      name: 'Тёмная тема',
    });

    expect(themeSwitch).not.toBeChecked();
  });

  it('включает тёмную тему при нажатии на переключатель', () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    const themeSwitch = screen.getByRole('switch', {
      name: 'Тёмная тема',
    });

    fireEvent.click(themeSwitch);

    expect(themeSwitch).toBeChecked();
    expect(localStorage.getItem('theme')).toBe('dark');
  });
});
