import { useId } from 'react';
import { selectCartTotal } from '../store/shopSelectors';
import { useShopStore } from '../store/useShopStore';
import { CartContents } from './CartContents';

interface CartPanelProps {
  dialogId: string;
}

export function CartPanel({ dialogId }: CartPanelProps) {
  const titleId = useId();
  const total = useShopStore(selectCartTotal);

  return (
    <dialog className="cart" id={dialogId} aria-labelledby={titleId}>
      <header className="cart__header">
        <h2 id={titleId}>Корзина</h2>
        <button
          type="button"
          className="button button--small button--ghost"
          command="close"
          commandfor={dialogId}
          aria-label="Закрыть корзину"
        >
          Закрыть
        </button>
      </header>

      <div className="cart__body">
        <CartContents />
      </div>

      <footer className="cart__footer">
        <p>Итого: ${total.toFixed(2)}</p>
      </footer>
    </dialog>
  );
}
