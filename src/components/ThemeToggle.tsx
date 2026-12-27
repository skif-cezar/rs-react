import { useTheme } from '../context/ThemeContext';

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <label className="theme-switch">
      <span className="theme-switch__icon" aria-hidden="true">
        ☀
      </span>

      <input
        className="theme-switch__input"
        type="checkbox"
        role="switch"
        checked={isDark}
        aria-checked={isDark}
        onChange={toggleTheme}
        aria-label="Тёмная тема"
      />

      <span className="theme-switch__slider" aria-hidden="true" />

      <span className="theme-switch__icon" aria-hidden="true">
        ☾
      </span>
    </label>
  );
};
