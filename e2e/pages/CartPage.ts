import { expect, type Page } from '@playwright/test';

export class CartPage {
  constructor(private readonly page: Page) {}

  async openCart(): Promise<void> {
    const cartButton = this.page.getByRole('button', {
      name: /^Корзина/u,
    });

    await expect(cartButton).toBeVisible();
    await cartButton.click();

    await expect(this.page.getByRole('dialog')).toBeVisible();
  }

  async closeCart(): Promise<void> {
    const dialog = this.page.getByRole('dialog');

    await dialog.getByRole('button', { name: 'Закрыть корзину' }).click();

    await expect(dialog).not.toBeVisible();
  }

  private getCartItem(productName: string) {
    return this.page.getByRole('listitem').filter({
      has: this.page.getByRole('heading', {
        name: productName,
        exact: true,
      }),
    });
  }

  async increaseQuantity(productName: string): Promise<void> {
    const item = this.getCartItem(productName);

    await item
      .getByRole('button', {
        name: `Увеличить количество ${productName}`,
      })
      .click();
  }

  async decreaseQuantity(productName: string): Promise<void> {
    const item = this.getCartItem(productName);

    await item
      .getByRole('button', {
        name: `Уменьшить количество ${productName}`,
      })
      .click();
  }

  async removeProduct(productName: string): Promise<void> {
    const item = this.getCartItem(productName);

    await item.getByRole('button', { name: 'Удалить' }).click();

    await expect(item).toHaveCount(0);
  }

  async expectQuantity(productName: string, quantity: number): Promise<void> {
    const item = this.getCartItem(productName);

    await expect(item.locator(`span[aria-label="Количество ${productName}"]`)).toHaveText(
      String(quantity),
    );
  }

  async expectTotal(total: number): Promise<void> {
    const dialog = this.page.getByRole('dialog');

    await expect(
      dialog.getByText(`Итого: $${total.toFixed(2)}`, {
        exact: true,
      }),
    ).toBeVisible();
  }

  async expectEmpty(): Promise<void> {
    await expect(this.page.getByRole('dialog').getByText('Корзина пуста')).toBeVisible();
  }
}
