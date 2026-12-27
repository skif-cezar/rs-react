import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartMap, Product } from '../types/types';

interface ShopStore {
  products: Record<Product['id'], Product>;
  cart: CartMap;
  setProducts: (products: Product[]) => void;
  addProduct: (productId: Product['id']) => void;
  removeProduct: (productId: Product['id']) => void;
  setQuantity: (productId: Product['id'], quantity: number) => void;
}

const normalizeProducts = (products: Product[]): Record<Product['id'], Product> => {
  const normalized: Record<Product['id'], Product> = {};

  for (const product of products) {
    normalized[product.id] = product;
  }

  return normalized;
};

const addToCart = (cart: CartMap, productId: Product['id']): CartMap => {
  const currentQuantity = cart[productId];
  const nextQuantity = typeof currentQuantity === 'number' ? currentQuantity + 1 : 1;

  return {
    ...cart,
    [productId]: nextQuantity,
  };
};

const removeFromCart = (cart: CartMap, productId: Product['id']): CartMap => {
  if (cart[productId] === undefined) {
    return cart;
  }

  const nextCart = { ...cart };
  delete nextCart[productId];
  return nextCart;
};

const updateCartQuantity = (cart: CartMap, productId: Product['id'], quantity: number): CartMap => {
  if (cart[productId] === undefined || !Number.isInteger(quantity)) {
    return cart;
  }

  if (quantity <= 0) {
    return removeFromCart(cart, productId);
  }

  return {
    ...cart,
    [productId]: quantity,
  };
};

export const useShopStore = create<ShopStore>()(
  persist(
    (set) => ({
      products: {},
      cart: {},

      setProducts: (products) => set({ products: normalizeProducts(products) }),

      addProduct: (productId) => set((state) => ({ cart: addToCart(state.cart, productId) })),

      removeProduct: (productId) =>
        set((state) => {
          const nextCart = removeFromCart(state.cart, productId);
          return nextCart === state.cart ? state : { cart: nextCart };
        }),

      setQuantity: (productId, quantity) =>
        set((state) => {
          const nextCart = updateCartQuantity(state.cart, productId, quantity);
          return nextCart === state.cart ? state : { cart: nextCart };
        }),
    }),
    {
      name: 'shop-cart',
      partialize: (state) => ({ cart: state.cart }),
    },
  ),
);
