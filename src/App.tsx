import { Route, Routes } from 'react-router';
import { CartPanel } from './components/CartPanel';
import { CartSummary } from './components/CartSummary';
import { ProductList } from './components/ProductList';

const CART_DIALOG_ID = 'cart-dialog';

export const App = () => {
  return (
    <>
      <header>
        <h1>Mini-shop</h1>
        <CartSummary dialogId={CART_DIALOG_ID} />
      </header>

      <main>
        <Routes>
          <Route path="/" element={<ProductList />} />
        </Routes>
      </main>

      <CartPanel dialogId={CART_DIALOG_ID} />
    </>
  );
};
