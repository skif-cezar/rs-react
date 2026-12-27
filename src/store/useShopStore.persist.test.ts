import { beforeEach, describe, expect, it } from 'vitest';
import type { Product } from '../types/types';
import { useShopStore } from './useShopStore';

const STORAGE_KEY = 'shop-cart';

const mockProduct: Product = {
  id: 1,
  title: 'Test Product',
  price: 100,
  image: 'https://example.com/product.png',
  description: 'Test description',
  category: 'test',
};

beforeEach(() => {
  useShopStore.setState(useShopStore.getInitialState(), true);
  useShopStore.persist.clearStorage();
});

describe('useShopStore — persist', () => {
  it('сохраняет корзину в localStorage после addProduct', () => {
    useShopStore.getState().addProduct(1);

    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();

    const parsed = JSON.parse(raw as string) as {
      state: Record<string, unknown>;
    };
    expect(parsed.state).toEqual({ cart: { 1: 1 } });
  });

  it('сохраняет только cart и исключает products', () => {
    useShopStore.setState({ products: { 1: mockProduct } });
    useShopStore.getState().addProduct(1);

    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();

    const parsed = JSON.parse(raw as string) as {
      state: Record<string, unknown>;
    };
    expect(Object.keys(parsed.state)).toEqual(['cart']);
    expect(parsed.state).not.toHaveProperty('products');
  });

  it('восстанавливает корзину из localStorage при вызове rehydrate', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: { cart: { 2: 3 } },
        version: 0,
      }),
    );

    await useShopStore.persist.rehydrate();

    expect(useShopStore.getState().cart).toEqual({ 2: 3 });
  });
});
