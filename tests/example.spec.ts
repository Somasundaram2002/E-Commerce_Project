import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/loginPage';
import { InventoryPage } from '../pages/InventoryPage';

test('user can log in successfully', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.open();
  await loginPage.login('standard_user', 'secret_sauce');

  await expect(page).toHaveURL(/inventory.html/);
  await expect(
    page.getByText('Products', { exact: true })
  ).toBeVisible();
});

test('user cannot log in with invalid password', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.open();
  await loginPage.login('standard_user', 'wrong_password');

  await expect(loginPage.errorMessage).toBeVisible();
  await expect(loginPage.errorMessage).toContainText(
    'Username and password do not match'
  );
  await expect(page).not.toHaveURL(/inventory.html/);
});


test('user can sort products by name A to Z', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);

  await loginPage.open();
  await loginPage.login('standard_user', 'secret_sauce');

  await inventoryPage.sortBy('az');

  const names = await inventoryPage.getProductNames();
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
});

test('user can sort products by price low to high', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);

  await loginPage.open();
  await loginPage.login('standard_user', 'secret_sauce');

  await inventoryPage.sortBy('lohi');

  const prices = await page.locator('.inventory_item_price')
    .allTextContents();

  const numericPrices = prices.map(price =>
    Number(price.replace('$', ''))
  );

  expect(numericPrices).toEqual(
    [...numericPrices].sort((a, b) => a - b)
  );
});