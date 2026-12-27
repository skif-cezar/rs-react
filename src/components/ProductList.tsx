import { useShopStore } from '../store/useShopStore';
import { ProductCard } from './ProductCard';

export const ProductList = () => {
  const products = useShopStore((state) => state.products);
  const productList = Object.values(products);

  if (productList.length === 0) {
    return <p>Каталог пуст.</p>;
  }

  return (
    <section className="grid" aria-label="Каталог товаров">
      {productList.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </section>
  );
};
