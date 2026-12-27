import { expect, test, type Page } from '@playwright/test';
import products from '../../src/data/products.json' with { type: 'json' };
import { CartPage } from '../pages/CartPage';
import { HomePage } from '../pages/HomePage';

const product = products[0];

async function addProduct(page: Page): Promise<void> {
  const homePage = new HomePage(page);

  await homePage.openCatalog();
  await homePage.addProductToCart(product.title);
}

async function expectCartSummary(page: Page): Promise<void> {
  await expect(
    page.getByRole('button', {
      name: `Корзина (1) — $${product.price.toFixed(2)}`,
    }),
  ).toBeVisible();
}

async function testCartSummary(page: Page): Promise<void> {
  await addProduct(page);
  await expectCartSummary(page);
}

async function testProductNavigation(page: Page): Promise<void> {
  const homePage = new HomePage(page);

  await addProduct(page);
  await homePage.openProduct(product.title);

  await expect(page).toHaveURL(new RegExp(`/product/${product.id}`, 'u'));

  await expectCartSummary(page);
}

async function testCartPersistence(page: Page): Promise<void> {
  await addProduct(page);
  await page.reload();

  await expectCartSummary(page);
}

async function testQuantityChange(page: Page): Promise<void> {
  const cartPage = new CartPage(page);

  await addProduct(page);
  await cartPage.openCart();

  await cartPage.expectQuantity(product.title, 1);
  await cartPage.expectTotal(product.price);

  await cartPage.increaseQuantity(product.title);

  await cartPage.expectQuantity(product.title, 2);
  await cartPage.expectTotal(product.price * 2);

  await cartPage.decreaseQuantity(product.title);

  await cartPage.expectQuantity(product.title, 1);
  await cartPage.expectTotal(product.price);
}

test.describe('Корзина', () => {
  test('отображает правильный счётчик и сумму в шапке после добавления товара', async ({
    page,
  }) => {
    await testCartSummary(page);
  });

  test('сохраняет корзину при переходе на страницу товара', async ({ page }) => {
    await testProductNavigation(page);
  });

  test('восстанавливает корзину после перезагрузки страницы', async ({ page }) => {
    await testCartPersistence(page);
  });

  test('изменяет количество товара и пересчитывает сумму', async ({ page }) => {
    await testQuantityChange(page);
  });
});
