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
    <li className="cart-item">
      <div>
        <h4>{product.title}</h4>
        <p>${product.price.toFixed(2)}</p>
      </div>

      <div className="cart-item__controls">
        <div className="cart-item__qty">
          <button
            type="button"
            className="button button--small"
            aria-label={`Уменьшить количество ${product.title}`}
            onClick={() => setQuantity(product.id, quantity - 1)}
          >
            −
          </button>
          <span aria-label={`Количество ${product.title}`}>{quantity}</span>
          <button
            type="button"
            className="button button--small"
            aria-label={`Увеличить количество ${product.title}`}
            onClick={() => setQuantity(product.id, quantity + 1)}
          >
            +
          </button>
        </div>

        <button
          type="button"
          className="button button--small button--ghost"
          onClick={() => removeProduct(product.id)}
        >
          Удалить
        </button>
      </div>
    </li>
  );
}
