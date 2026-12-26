import { render, screen } from '@testing-library/react';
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

    render(<ProductList />);

    expect(screen.getByText('Backpack')).toBeInTheDocument();
    expect(screen.getByText('T-Shirt')).toBeInTheDocument();
  });

  it('показывает сообщение, когда каталог пуст', () => {
    useShopStore.getState().setProducts([]);

    render(<ProductList />);

    expect(screen.getByText('Каталог пуст.')).toBeInTheDocument();
  });
});
