import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useShopStore } from '../store/useShopStore';
import type { Product } from '../types/types';
import { CartItem } from './CartItem';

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

describe('CartItem', () => {
  it('отображает название, цену и текущее количество', () => {
    render(<CartItem product={mockProduct} quantity={2} />);

    expect(screen.getByText('Backpack')).toBeInTheDocument();
    expect(screen.getByText('$109.95')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('увеличивает количество при клике на +', () => {
    useShopStore.getState().addProduct(1);
    render(<CartItem product={mockProduct} quantity={1} />);

    fireEvent.click(screen.getByRole('button', { name: 'Увеличить количество Backpack' }));

    expect(useShopStore.getState().cart).toEqual({ 1: 2 });
  });

  it('удаляет товар при уменьшении количества с 1 до 0', () => {
    useShopStore.getState().addProduct(1);
    render(<CartItem product={mockProduct} quantity={1} />);

    fireEvent.click(screen.getByRole('button', { name: 'Уменьшить количество Backpack' }));

    expect(useShopStore.getState().cart).toEqual({});
  });

  it('удаляет товар при клике на кнопку «Удалить»', () => {
    useShopStore.getState().addProduct(1);
    useShopStore.getState().setQuantity(1, 3);
    render(<CartItem product={mockProduct} quantity={3} />);

    fireEvent.click(screen.getByRole('button', { name: 'Удалить' }));

    expect(useShopStore.getState().cart).toEqual({});
  });
});
