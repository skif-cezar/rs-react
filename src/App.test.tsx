import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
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
  useShopStore.setState(useShopStore.getInitialState(), true);
  useShopStore.persist.clearStorage();

  useShopStore.getState().setProducts([mockProduct]);
});

describe('App', () => {
  it('отображает заголовок приложения', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /mini-shop/iu })).toBeInTheDocument();
  });

  it('сохраняет количество и сумму корзины при переходе на страницу товара', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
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

    // Проверяем, что корзина сохранила количество
    expect(screen.getByRole('button', { name: /Корзина \(1\)/iu })).toHaveTextContent('1');

    // Проверяем, что корзина сохранила стоимость
    expect(screen.getByRole('button', { name: /Корзина \(1\)/iu })).toHaveTextContent('$109.95');
  });
});
