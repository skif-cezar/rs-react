import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useShopStore } from '../store/useShopStore';
import type { Product } from '../types/types';
import { CartSummary } from './CartSummary';

const DIALOG_ID = 'cart-dialog';

const sampleProducts: Product[] = [
  {
    id: 1,
    title: 'Backpack',
    price: 100,
    image: 'https://example.com/1.png',
    description: 'Daily backpack',
    category: 'bags',
  },
  {
    id: 2,
    title: 'T-Shirt',
    price: 25.5,
    image: 'https://example.com/2.png',
    description: 'Cotton shirt',
    category: 'clothing',
  },
];

beforeEach(() => {
  useShopStore.setState(useShopStore.getInitialState(), true);
  useShopStore.persist.clearStorage();
});

describe('CartSummary', () => {
  it('показывает 0 и $0.00 для пустой корзины', () => {
    render(<CartSummary dialogId={DIALOG_ID} />);

    const button = screen.getByRole('button', { name: /корзина/iu });
    expect(button).toHaveTextContent('0');
    expect(button).toHaveTextContent('$0.00');
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('показывает правильные количество и сумму для товаров в корзине', () => {
    const { setProducts, addProduct } = useShopStore.getState();
    setProducts(sampleProducts);
    addProduct(1);
    addProduct(2);
    addProduct(2);

    render(<CartSummary dialogId={DIALOG_ID} />);

    const button = screen.getByRole('button', { name: /корзина/iu });
    expect(button).toHaveTextContent('3');
    expect(button).toHaveTextContent('$151.00');
  });

  it('содержит декларативные атрибуты для открытия диалога корзины', () => {
    render(<CartSummary dialogId={DIALOG_ID} />);

    const button = screen.getByRole('button', { name: /корзина/iu });
    expect(button).toHaveAttribute('command', 'show-modal');
    expect(button).toHaveAttribute('commandfor', DIALOG_ID);
  });
});
