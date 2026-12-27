import { useShopStore } from '../store/useShopStore';
import type { Product } from '../types/types';
import { CartItem } from './CartItem';

interface CartEntry {
  product: Product;
  quantity: number;
}

export const CartContents = () => {
  const cart = useShopStore((state) => state.cart);
  const products = useShopStore((state) => state.products);

  const entries: CartEntry[] = [];

  for (const [id, quantity] of Object.entries(cart)) {
    if (typeof quantity !== 'number') {
      continue;
    }

    const product = products[Number(id)];
    if (product === undefined) {
      continue;
    }

    entries.push({ product, quantity });
  }

  if (entries.length === 0) {
    return <p>Корзина пуста</p>;
  }

  return (
    <ul>
      {entries.map(({ product, quantity }) => (
        <CartItem key={product.id} product={product} quantity={quantity} />
      ))}
    </ul>
  );
};
