import { create } from 'zustand';
import type { Product, CartMap } from '../types/types';

interface ShopStore {
  products: Record<Product['id'], Product>;
  cart: CartMap;
  addProduct: (productId: Product['id']) => void;
}

export const useShopStore = create<ShopStore>()((set) => ({
  products: {},
  cart: {},

  addProduct: (productId) =>
    set((state) => {
      const currentQuantity = state.cart[productId];
      const nextQuantity = typeof currentQuantity === 'number' ? currentQuantity + 1 : 1;

      return {
        cart: {
          ...state.cart,
          [productId]: nextQuantity,
        },
      };
    }),
}));
