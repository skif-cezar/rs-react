import { Link, useParams } from 'react-router';
import { ProductImage } from '../components/ProductImage';
import { useShopStore } from '../store/useShopStore';

const BackLink = () => (
  <Link className="button button--ghost back-link" to="/">
    ← Назад в каталог
  </Link>
);

export const ProductDetails = () => {
  const { id } = useParams();

  const productId = Number(id);

  const product = useShopStore((state) =>
    Number.isInteger(productId) ? state.products[productId] : undefined,
  );

  const addProduct = useShopStore((state) => state.addProduct);

  if (!product) {
    return (
      <>
        <BackLink />
        <p>Товар не найден.</p>
      </>
    );
  }

  return (
    <>
      <BackLink />
      <article className="product">
        <ProductImage key={product.image} src={product.image} alt={product.title} size={320} />

        <div className="product__info">
          <h2>{product.title}</h2>

          <p>${product.price.toFixed(2)}</p>

          <p>{product.description}</p>

          <p>Категория: {product.category}</p>

          <button type="button" className="button" onClick={() => addProduct(product.id)}>
            Добавить в корзину
          </button>
        </div>
      </article>
    </>
  );
};
