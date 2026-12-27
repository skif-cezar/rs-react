import type { CartMap, Product } from '../types/types';

export const selectCartCount = (state: { cart: CartMap }): number => {
  let total = 0;

  for (const quantity of Object.values(state.cart)) {
    if (typeof quantity === 'number') {
      total += quantity;
    }
  }

  return total;
};

export const selectCartTotal = (state: {
  cart: CartMap;
  products: Partial<Record<Product['id'], Product>>;
}): number => {
  let total = 0;

  for (const [id, quantity] of Object.entries(state.cart)) {
    if (typeof quantity !== 'number') {
      continue;
    }

    const product = state.products[Number(id)];
    if (product === undefined) {
      continue;
    }

    total += product.price * quantity;
  }

  return total;
};
