import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useShopStore } from '../store/useShopStore';
import type { Product } from '../types/types';
import { ProductCard } from './ProductCard';

const mockProduct: Product = {
  id: 1,
  title: 'Backpack',
  price: 109.95,
  image: 'https://example.com/backpack.png',
  description: 'Daily backpack',
  category: 'bags',
};

const renderProductCard = () =>
  render(
    <MemoryRouter>
      <ProductCard product={mockProduct} />
    </MemoryRouter>,
  );

beforeEach(() => {
  useShopStore.setState(useShopStore.getInitialState(), true);
  useShopStore.persist.clearStorage();
});

describe('ProductCard', () => {
  it('отображает название, цену и изображение товара', () => {
    renderProductCard();

    expect(screen.getByRole('link', { name: 'Backpack' })).toHaveAttribute('href', '/product/1');

    expect(screen.getByText('$109.95')).toBeInTheDocument();

    expect(screen.getByRole('img', { name: 'Backpack' })).toHaveAttribute('src', mockProduct.image);
  });

  it('добавляет товар в корзину при клике на кнопку', () => {
    renderProductCard();

    fireEvent.click(screen.getByRole('button', { name: 'Добавить в корзину' }));

    expect(useShopStore.getState().cart).toEqual({ 1: 1 });
  });
});
