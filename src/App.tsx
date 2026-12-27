import { Route, Routes } from 'react-router';
import { CartPanel } from './components/CartPanel';
import { CartSummary } from './components/CartSummary';
import { ProductList } from './components/ProductList';
import { ProductDetails } from './pages/ProductDetails';
import { ThemeToggle } from './components/ThemeToggle';

const CART_DIALOG_ID = 'cart-dialog';

export const App = () => {
  return (
    <>
      <header className="header">
        <h1 className="logo">Mini-shop</h1>
        <div className="header__actions">
          <ThemeToggle />
          <CartSummary dialogId={CART_DIALOG_ID} />
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<ProductList />} />
          <Route path="/product/:id" element={<ProductDetails />} />
        </Routes>
      </main>

      <CartPanel dialogId={CART_DIALOG_ID} />
    </>
  );
};
