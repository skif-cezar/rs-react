import { expect, test } from '@playwright/test';

test.describe('Переключение темы', () => {
  test('переключает тему и сохраняет выбор после перезагрузки', async ({ page }) => {
    await page.addInitScript(() => {
      if (localStorage.getItem('theme') === null) {
        localStorage.setItem('theme', 'light');
      }
    });

    await page.goto('/');

    const themeToggle = page.getByRole('switch', {
      name: 'Тёмная тема',
    });

    // Проверяем начальную светлую тему.
    await expect(themeToggle).not.toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Включаем тёмную тему.
    await themeToggle.click();

    await expect(themeToggle).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Проверяем сохранение в localStorage.
    await expect.poll(() => page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');

    // Перезагружаем страницу.
    await page.reload();

    const themeToggleAfterReload = page.getByRole('switch', {
      name: 'Тёмная тема',
    });

    // Проверяем восстановление тёмной темы.
    await expect(themeToggleAfterReload).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});
