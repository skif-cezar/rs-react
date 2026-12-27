import { describe, expect, it } from 'vitest';
import { selectCartCount, selectCartTotal } from './shopSelectors';
import type { Product } from '../types/types';

const sampleProducts: Record<Product['id'], Product> = {
  1: {
    id: 1,
    title: 'Backpack',
    price: 100,
    image: 'https://example.com/1.png',
    description: 'Daily backpack',
    category: 'bags',
  },
  2: {
    id: 2,
    title: 'T-Shirt',
    price: 25.5,
    image: 'https://example.com/2.png',
    description: 'Cotton shirt',
    category: 'clothing',
  },
};

describe('selectCartCount', () => {
  it('возвращает 0 для пустой корзины', () => {
    expect(selectCartCount({ cart: {} })).toBe(0);
  });

  it('возвращает количество для одного товара', () => {
    expect(selectCartCount({ cart: { 1: 3 } })).toBe(3);
  });

  it('возвращает сумму количеств нескольких товаров и пропускает undefined', () => {
    expect(selectCartCount({ cart: { 1: 2, 2: undefined, 3: 4 } })).toBe(6);
  });
});

describe('selectCartTotal', () => {
  it('возвращает 0 для пустой корзины', () => {
    expect(selectCartTotal({ cart: {}, products: sampleProducts })).toBe(0);
  });

  it('считает стоимость одного товара как price × quantity', () => {
    expect(selectCartTotal({ cart: { 1: 3 }, products: sampleProducts })).toBe(300);
  });

  it('считает сумму стоимостей нескольких товаров', () => {
    expect(selectCartTotal({ cart: { 1: 1, 2: 2 }, products: sampleProducts })).toBeCloseTo(151);
  });

  it('пропускает товары, которых нет в каталоге', () => {
    expect(selectCartTotal({ cart: { 1: 2, 999: 5 }, products: sampleProducts })).toBe(200);
  });
});
