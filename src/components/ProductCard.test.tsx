import { fireEvent, render, screen } from '@testing-library/react';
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

beforeEach(() => {
  useShopStore.setState(useShopStore.getInitialState(), true);
  useShopStore.persist.clearStorage();
});

describe('ProductCard', () => {
  it('отображает название, цену и изображение товара', () => {
    render(<ProductCard product={mockProduct} />);

    expect(screen.getByText('Backpack')).toBeInTheDocument();
    expect(screen.getByText('$109.95')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Backpack' })).toHaveAttribute('src', mockProduct.image);
  });

  it('добавляет товар в корзину при клике на кнопку', () => {
    render(<ProductCard product={mockProduct} />);

    fireEvent.click(screen.getByRole('button', { name: 'Добавить в корзину' }));

    expect(useShopStore.getState().cart).toEqual({ 1: 1 });
  });
});
