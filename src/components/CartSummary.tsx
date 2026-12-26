import { selectCartCount, selectCartTotal } from '../store/shopSelectors';
import { useShopStore } from '../store/useShopStore';

interface CartSummaryProps {
  onOpen: () => void;
}

export const CartSummary = ({ onOpen }: CartSummaryProps) => {
  const count = useShopStore(selectCartCount);
  const total = useShopStore(selectCartTotal);

  return (
    <button type="button" aria-haspopup="dialog" onClick={onOpen}>
      Корзина ({count}) — ${total.toFixed(2)}
    </button>
  );
};
