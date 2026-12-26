import { useShopStore } from '../store/useShopStore';
import type { Product } from '../types/types';

interface CartItemProps {
  product: Product;
  quantity: number;
}

export function CartItem({ product, quantity }: CartItemProps) {
  const setQuantity = useShopStore((state) => state.setQuantity);
  const removeProduct = useShopStore((state) => state.removeProduct);

  return (
    <li>
      <div>
        <h4>{product.title}</h4>
        <p>${product.price.toFixed(2)}</p>
      </div>

      <div>
        <button
          type="button"
          aria-label={`Уменьшить количество ${product.title}`}
          onClick={() => setQuantity(product.id, quantity - 1)}
        >
          −
        </button>
        <span aria-label={`Количество ${product.title}`}>{quantity}</span>
        <button
          type="button"
          aria-label={`Увеличить количество ${product.title}`}
          onClick={() => setQuantity(product.id, quantity + 1)}
        >
          +
        </button>
      </div>

      <button type="button" onClick={() => removeProduct(product.id)}>
        Удалить
      </button>
    </li>
  );
}
