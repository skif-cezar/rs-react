import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useShopStore } from '../store/useShopStore';
import type { Product } from '../types/types';
import { ProductDetails } from './ProductDetails';

const mockProduct: Product = {
  id: 1,
  title: 'Backpack',
  price: 109.95,
  image: 'https://example.com/backpack.png',
  description: 'Daily backpack',
  category: 'bags',
};

const renderProductDetails = (initialEntry: string) =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/product/:id" element={<ProductDetails />} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  useShopStore.setState(useShopStore.getInitialState(), true);
  useShopStore.persist.clearStorage();
  useShopStore.getState().setProducts([mockProduct]);
});

describe('ProductDetails', () => {
  it('отображает подробную информацию о товаре', () => {
    renderProductDetails('/product/1');

    expect(screen.getByRole('heading', { name: 'Backpack' })).toBeInTheDocument();

    expect(screen.getByRole('img', { name: 'Backpack' })).toHaveAttribute('src', mockProduct.image);

    expect(screen.getByText('$109.95')).toBeInTheDocument();
    expect(screen.getByText('Daily backpack')).toBeInTheDocument();
    expect(screen.getByText('Категория: bags')).toBeInTheDocument();
  });

  it('добавляет товар в корзину', () => {
    renderProductDetails('/product/1');

    fireEvent.click(screen.getByRole('button', { name: 'Добавить в корзину' }));

    expect(useShopStore.getState().cart).toEqual({ 1: 1 });
  });

  it('показывает сообщение, если товар не найден', () => {
    renderProductDetails('/product/999');

    expect(screen.getByText('Товар не найден.')).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: 'Добавить в корзину' })).not.toBeInTheDocument();
  });

  it('показывает сообщение для некорректного ID', () => {
    renderProductDetails('/product/not-a-number');

    expect(screen.getByText('Товар не найден.')).toBeInTheDocument();
  });
});
