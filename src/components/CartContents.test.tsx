import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useShopStore } from '../store/useShopStore';
import type { Product } from '../types/types';
import { CartContents } from './CartContents';

const sampleProducts: Product[] = [
  {
    id: 1,
    title: 'Backpack',
    price: 100,
    image: 'https://example.com/1.png',
    description: 'Daily backpack',
    category: 'bags',
  },
  {
    id: 2,
    title: 'T-Shirt',
    price: 25,
    image: 'https://example.com/2.png',
    description: 'Cotton shirt',
    category: 'clothing',
  },
];

beforeEach(() => {
  useShopStore.setState(useShopStore.getInitialState(), true);
  useShopStore.persist.clearStorage();
});

describe('CartContents', () => {
  it('показывает «Корзина пуста», когда корзина пуста', () => {
    render(<CartContents />);

    expect(screen.getByText('Корзина пуста')).toBeInTheDocument();
  });

  it('отображает несколько позиций и пропускает отсутствующие товары', () => {
    const { setProducts, addProduct } = useShopStore.getState();
    setProducts(sampleProducts);
    addProduct(1);
    addProduct(2);
    addProduct(999);

    render(<CartContents />);

    expect(screen.getByText('Backpack')).toBeInTheDocument();
    expect(screen.getByText('T-Shirt')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('удаляет позицию и показывает пустое состояние после удаления последней', () => {
    const { setProducts, addProduct } = useShopStore.getState();
    setProducts(sampleProducts);
    addProduct(1);

    render(<CartContents />);

    fireEvent.click(screen.getByRole('button', { name: 'Удалить' }));

    expect(screen.getByText('Корзина пуста')).toBeInTheDocument();
  });
});
