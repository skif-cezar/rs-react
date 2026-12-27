import { selectCartCount, selectCartTotal } from '../store/shopSelectors';
import { useShopStore } from '../store/useShopStore';

interface CartSummaryProps {
  dialogId: string;
}

export function CartSummary({ dialogId }: CartSummaryProps) {
  const count = useShopStore(selectCartCount);
  const total = useShopStore(selectCartTotal);

  return (
    <button
      type="button"
      className="button"
      aria-haspopup="dialog"
      command="show-modal"
      commandfor={dialogId}
    >
      Корзина ({count}) — ${total.toFixed(2)}
    </button>
  );
}
