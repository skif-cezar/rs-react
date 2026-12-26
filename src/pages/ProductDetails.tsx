import { useParams } from 'react-router';
import { useShopStore } from '../store/useShopStore';

export const ProductDetails = () => {
  const { id } = useParams();

  const productId = Number(id);

  const product = useShopStore((state) =>
    Number.isInteger(productId) ? state.products[productId] : undefined,
  );

  const addProduct = useShopStore((state) => state.addProduct);

  if (!product) {
    return <p>Товар не найден.</p>;
  }

  return (
    <article>
      <h2>{product.title}</h2>

      <img src={product.image} alt={product.title} width={320} height={320} />

      <p>${product.price.toFixed(2)}</p>

      <p>{product.description}</p>

      <p>Категория: {product.category}</p>

      <button type="button" onClick={() => addProduct(product.id)}>
        Добавить в корзину
      </button>
    </article>
  );
};
