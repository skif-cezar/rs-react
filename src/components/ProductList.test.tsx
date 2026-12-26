import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useShopStore } from '../store/useShopStore';
import type { Product } from '../types/types';
import { ProductList } from './ProductList';

const sampleProducts: Product[] = [
  {
    id: 1,
    title: 'Backpack',
    price: 109.95,
    image: 'https://example.com/1.png',
    description: 'Daily backpack',
    category: 'bags',
  },
  {
    id: 2,
    title: 'T-Shirt',
    price: 22.3,
    image: 'https://example.com/2.png',
    description: 'Cotton shirt',
    category: 'clothing',
  },
];

beforeEach(() => {
  useShopStore.setState(useShopStore.getInitialState(), true);
  useShopStore.persist.clearStorage();
});

describe('ProductList', () => {
  it('отображает карточки товаров из store', () => {
    useShopStore.getState().setProducts(sampleProducts);

    render(
      <MemoryRouter>
        <ProductList />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Backpack' })).toHaveAttribute('href', '/product/1');

    expect(screen.getByRole('link', { name: 'T-Shirt' })).toHaveAttribute('href', '/product/2');
  });

  it('показывает сообщение, когда каталог пуст', () => {
    useShopStore.getState().setProducts([]);

    render(
      <MemoryRouter>
        <ProductList />
      </MemoryRouter>,
    );

    expect(screen.getByText('Каталог пуст.')).toBeInTheDocument();
  });
});
