import { expect, test } from '@playwright/test';
import { mockApi } from './mockApi';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test('paginates and keeps the page in the URL', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/?page=1');

  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL('/?page=2');
  await expect(page.getByRole('heading', { name: 'Morty Smith' })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL('/?page=1');
});

test('opens and closes details', async ({ page }) => {
  await page.goto('/?page=1');
  await page.getByRole('link', { name: /Rick Sanchez/u }).click();
  await expect(page).toHaveURL('/character/1?page=1');

  const details = page.getByRole('complementary', { name: 'Character details' });
  await expect(details).toContainText('Earth');

  await details.getByRole('link', { name: 'Close' }).click();
  await expect(details).toBeHidden();
  await expect(page).toHaveURL('/?page=1');
});

test('shows 404 for an unknown route', async ({ page }) => {
  await page.goto('/nope');
  await expect(page.getByRole('heading', { name: /404/u })).toBeVisible();
  await page.getByRole('link', { name: 'Back to characters' }).click();
  await expect(page).toHaveURL('/?page=1');
});

test('searches and resets the page', async ({ page }) => {
  await page.goto('/?page=2');
  await expect(page.getByRole('heading', { name: 'Morty Smith' })).toBeVisible();

  await page.getByRole('searchbox', { name: 'Character name' }).fill('rick');
  await expect(page).toHaveURL('/?page=1&search=rick');
  await expect(page.getByRole('heading', { name: 'Rick Sanchez' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Morty Smith' })).toBeHidden();
});
