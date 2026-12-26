import { beforeEach, describe, expect, it } from 'vitest';
import { useShopStore } from './useShopStore';

describe('useShopStore — addProduct', () => {
  beforeEach(() => {
    useShopStore.setState(useShopStore.getInitialState(), true);
  });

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
