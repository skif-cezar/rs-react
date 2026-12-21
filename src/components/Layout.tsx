import { useLayoutEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'portal-theme';

const getInitialTheme = (): Theme => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
  } catch {
    // Игнорируем ошибки доступа к storage / matchMedia в тестах
  }
  return 'light';
};

export const Layout = () => {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const isDark = theme === 'dark';

  useLayoutEffect(() => {
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Игнорируем ошибки записи в storage
    }
  }, [theme]);

  return (
    <>
      <header className="header">
        <Link to="/" className="logo">
          Portal index
        </Link>
        <nav className="nav">
          <NavLink to="/">Characters</NavLink>
          <NavLink to="/about">About</NavLink>
        </nav>
        <label className="theme-switch">
          <input
            type="checkbox"
            role="switch"
            className="theme-switch__input"
            aria-checked={isDark}
            checked={isDark}
            onChange={(event) => setTheme(event.target.checked ? 'dark' : 'light')}
          />
          <span className="theme-switch__track" aria-hidden="true">
            <span className="theme-switch__thumb" />
          </span>
          <span className="theme-switch__label">{isDark ? 'Dark' : 'Light'}</span>
        </label>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
};
