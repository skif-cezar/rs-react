import { beforeEach, describe, expect, it } from 'vitest';
import { useShopStore } from './useShopStore';
import type { Product } from '../types/types';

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
  localStorage.clear();
  useShopStore.setState(useShopStore.getInitialState(), true);
});

describe('useShopStore — addProduct', () => {
  it('добавляет первый товар с количеством 1', () => {
    useShopStore.getState().addProduct(1);

    expect(useShopStore.getState().cart).toEqual({ 1: 1 });
  });

  it('увеличивает количество при повторном добавлении того же товара', () => {
    const { addProduct } = useShopStore.getState();

    addProduct(1);
    addProduct(1);

    expect(useShopStore.getState().cart).toEqual({ 1: 2 });
  });

  it('добавляет второй товар, не изменяя первый', () => {
    const { addProduct } = useShopStore.getState();

    addProduct(1);
    addProduct(2);

    expect(useShopStore.getState().cart).toEqual({ 1: 1, 2: 1 });
  });
});

describe('useShopStore — removeProduct', () => {
  it('удаляет существующий товар из корзины', () => {
    const { addProduct, removeProduct } = useShopStore.getState();

    addProduct(1);
    addProduct(2);
    removeProduct(1);

    expect(useShopStore.getState().cart).toEqual({ 2: 1 });
  });

  it('оставляет корзину без изменений при удалении отсутствующего товара', () => {
    const { addProduct, removeProduct } = useShopStore.getState();

    addProduct(1);
    const prevCart = useShopStore.getState().cart;
    removeProduct(999);

    expect(useShopStore.getState().cart).toBe(prevCart);
    expect(useShopStore.getState().cart).toEqual({ 1: 1 });
  });
});

describe('useShopStore — setQuantity (обновление и удаление)', () => {
  it('обновляет количество существующего товара', () => {
    const { addProduct, setQuantity } = useShopStore.getState();

    addProduct(1);
    setQuantity(1, 5);

    expect(useShopStore.getState().cart).toEqual({ 1: 5 });
  });

  it('удаляет товар при установке количества 0', () => {
    const { addProduct, setQuantity } = useShopStore.getState();

    addProduct(1);
    setQuantity(1, 0);

    expect(useShopStore.getState().cart).toEqual({});
  });

  it('удаляет товар при установке отрицательного целого количества', () => {
    const { addProduct, setQuantity } = useShopStore.getState();

    addProduct(1);
    setQuantity(1, -1);

    expect(useShopStore.getState().cart).toEqual({});
  });
});

describe('useShopStore — setQuantity (граничные случаи)', () => {
  it('игнорирует изменение количества отсутствующей позиции', () => {
    const { setQuantity } = useShopStore.getState();
    const prevCart = useShopStore.getState().cart;

    setQuantity(5, 3);

    expect(useShopStore.getState().cart).toBe(prevCart);
    expect(useShopStore.getState().cart).toEqual({});
  });

  it('игнорирует дробное количество, NaN и Infinity', () => {
    const { addProduct, setQuantity } = useShopStore.getState();

    addProduct(1);
    const prevCart = useShopStore.getState().cart;

    setQuantity(1, 1.5);
    setQuantity(1, -1.5);
    setQuantity(1, Number.NaN);
    setQuantity(1, Number.POSITIVE_INFINITY);
    setQuantity(1, Number.NEGATIVE_INFINITY);

    expect(useShopStore.getState().cart).toBe(prevCart);
    expect(useShopStore.getState().cart).toEqual({ 1: 1 });
  });
});

describe('useShopStore — setProducts', () => {
  it('нормализует массив товаров в словарь по id', () => {
    useShopStore.getState().setProducts(sampleProducts);

    expect(useShopStore.getState().products).toEqual({
      1: sampleProducts[0],
      2: sampleProducts[1],
    });
  });

  it('очищает каталог при передаче пустого массива', () => {
    const { setProducts } = useShopStore.getState();

    setProducts(sampleProducts);
    setProducts([]);

    expect(useShopStore.getState().products).toEqual({});
  });

  it('сохраняет корзину при обновлении каталога', () => {
    const { addProduct, setProducts } = useShopStore.getState();

    addProduct(1);
    setProducts(sampleProducts);

    expect(useShopStore.getState().cart).toEqual({ 1: 1 });
  });
});
