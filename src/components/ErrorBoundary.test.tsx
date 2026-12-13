import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

describe('ErrorBoundary fallback and recovery', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('показывает fallback при нажатии кнопки-триггера и восстанавливает интерфейс после сброса', async () => {
    const user = userEvent.setup();

    render(<App showDebugErrorTrigger />);

    const triggerButton = screen.getByRole('button', { name: 'Вызвать ошибку прогноза' });
    await user.click(triggerButton);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Не удалось отобразить прогноз погоды');
    expect(alert).toHaveTextContent('Тестовая ошибка рендеринга прогноза');

    expect(screen.getByRole('searchbox')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Попробовать снова' }));

    expect(screen.queryByText('Не удалось отобразить прогноз погоды')).not.toBeInTheDocument();
  });
});
