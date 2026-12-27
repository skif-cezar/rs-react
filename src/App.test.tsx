import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { ThemeProvider } from './context/ThemeContext';
import { useShopStore } from './store/useShopStore';
import type { Product } from './types/types';

const mockProduct: Product = {
  id: 1,
  title: 'Backpack',
  price: 109.95,
  image: 'https://example.com/backpack.png',
  description: 'Daily backpack',
  category: 'bags',
};

beforeEach(() => {
  // Сбрасываем состояние Zustand
  useShopStore.setState(useShopStore.getInitialState(), true);
  useShopStore.persist.clearStorage();

  // Очищаем localStorage
  localStorage.clear();

  // Добавляем тестовый товар
  useShopStore.getState().setProducts([mockProduct]);
});

describe('App', () => {
  it('отображает заголовок приложения', () => {
    render(
      <MemoryRouter>
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /mini-shop/iu })).toBeInTheDocument();
  });

  it('сохраняет количество и сумму корзины при переходе на страницу товара', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </MemoryRouter>,
    );

    // Добавляем товар в корзину из каталога
    fireEvent.click(screen.getByRole('button', { name: 'Добавить в корзину' }));

    // Проверяем состояние корзины в шапке
    const cartButton = screen.getByRole('button', {
      name: /Корзина \(1\)/iu,
    });

    expect(cartButton).toHaveTextContent('$109.95');

    // Переходим на страницу товара
    fireEvent.click(screen.getByRole('link', { name: 'Backpack' }));

    // Проверяем, что открылась страница товара
    expect(screen.getByRole('heading', { name: 'Backpack' })).toBeInTheDocument();

    // Проверяем количество и стоимость корзины
    const updatedCartButton = screen.getByRole('button', {
      name: /Корзина \(1\)/iu,
    });

    expect(updatedCartButton).toHaveTextContent('1');
    expect(updatedCartButton).toHaveTextContent('$109.95');
  });
});
