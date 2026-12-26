import { Link } from 'react-router';
import { useShopStore } from '../store/useShopStore';
import type { Product } from '../types/types';

interface ProductCardProps {
  product: Product;
}

export const ProductCard = ({ product }: ProductCardProps) => {
  const addProduct = useShopStore((state) => state.addProduct);

  return (
    <article>
      <img src={product.image} alt={product.title} width={200} height={200} />

      <h3>
        <Link to={`/product/${product.id}`}>{product.title}</Link>
      </h3>

      <p>${product.price.toFixed(2)}</p>

      <button type="button" onClick={() => addProduct(product.id)}>
        Добавить в корзину
      </button>
    </article>
  );
};
