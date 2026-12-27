import { expect, type Page } from '@playwright/test';
import products from '../../src/data/products.json' with { type: 'json' };

export class HomePage {
  constructor(private readonly page: Page) {}

  async openCatalog(): Promise<void> {
    await this.page.goto('/');
    await expect(this.page.getByRole('region', { name: 'Каталог товаров' })).toBeVisible();
  }

  async addProductToCart(productName: string): Promise<void> {
    const productExists = products.some((product) => product.title === productName);

    if (!productExists) {
      throw new Error(`Товар "${productName}" не найден в products.json`);
    }

    const productCard = this.page.getByRole('article').filter({
      has: this.page.getByRole('heading', {
        name: productName,
        exact: true,
      }),
    });

    await expect(productCard).toBeVisible();

    await productCard.getByRole('button', { name: 'Добавить в корзину' }).click();
  }

  async openProduct(productName: string): Promise<void> {
    const productLink = this.page.getByRole('link', {
      name: productName,
      exact: true,
    });

    await expect(productLink).toBeVisible();
    await productLink.click();
  }
}
