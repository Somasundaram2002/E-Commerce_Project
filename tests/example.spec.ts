import { test, expect } from '../fixtures/test';
import { USERS, PRODUCTS } from '../fixtures/test-data';

// ─── LOGIN ────────────────────────────────────────────────────────────────────

test.describe('Login', () => {
  test('valid credentials navigate to inventory page', async ({ page, loginPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);

    await expect(page).toHaveURL(/inventory\.html/);
    await expect(page.getByText('Products', { exact: true })).toBeVisible();
  });

  test('invalid password shows credential mismatch error', async ({ page, loginPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, 'wrong_password');

    await expect(loginPage.errorMessage).toContainText('Username and password do not match');
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('invalid username shows credential mismatch error', async ({ page, loginPage }) => {
    await loginPage.open();
    await loginPage.login('unknown_user', USERS.standard.password);

    await expect(loginPage.errorMessage).toContainText('Username and password do not match');
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('empty username shows username required error', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login('', USERS.standard.password);

    await expect(loginPage.errorMessage).toContainText('Username is required');
  });

  test('empty password shows password required error', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, '');

    await expect(loginPage.errorMessage).toContainText('Password is required');
  });

  test('both fields empty shows username required error', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login('', '');

    await expect(loginPage.errorMessage).toContainText('Username is required');
  });

  test('locked out user sees locked account error', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.locked.username, USERS.locked.password);

    await expect(loginPage.errorMessage).toContainText('Sorry, this user has been locked out');
  });
});

// ─── INVENTORY ────────────────────────────────────────────────────────────────

test.describe('Inventory', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
  });

  test('inventory page displays 6 products with names and prices', async ({ page, inventoryPage }) => {
    await expect(inventoryPage.inventoryItems).toHaveCount(6);
    const names = await inventoryPage.getProductNames();
    expect(names.length).toBe(6);
    names.forEach(name => expect(name.trim().length).toBeGreaterThan(0));
    const prices = await inventoryPage.getProductPrices();
    prices.forEach(price => expect(price).toBeGreaterThan(0));
  });

  test('all products have images', async ({ page }) => {
    const images = page.locator('.inventory_item img');
    await expect(images).toHaveCount(6);
    const srcs = await images.evaluateAll(imgs =>
      (imgs as HTMLImageElement[]).map(img => img.src)
    );
    srcs.forEach(src => expect(src.length).toBeGreaterThan(0));
  });

  test('sort by name A to Z returns alphabetically ascending order', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('az');
    const names = await inventoryPage.getProductNames();
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  test('sort by name Z to A returns alphabetically descending order', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('za');
    const names = await inventoryPage.getProductNames();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
  });

  test('sort by price low to high returns ascending prices', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('lohi');
    const prices = await inventoryPage.getProductPrices();
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('sort by price high to low returns descending prices', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('hilo');
    const prices = await inventoryPage.getProductPrices();
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  });

  test('adding a product to cart increments cart badge', async ({ inventoryPage }) => {
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await expect(inventoryPage.cartBadge).toHaveText('1');
  });

  test('adding multiple products updates cart badge count correctly', async ({ inventoryPage }) => {
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.addProductToCart(PRODUCTS.bikeLight);
    await expect(inventoryPage.cartBadge).toHaveText('2');
  });
});

// ─── PRODUCT DETAIL ───────────────────────────────────────────────────────────

test.describe('Product Detail', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
  });

  test('product detail page shows correct name, price and description', async ({
    inventoryPage,
    productDetailPage,
  }) => {
    await inventoryPage.openProductDetail(PRODUCTS.backpack);

    await expect(productDetailPage.productName).toHaveText(PRODUCTS.backpack);
    await expect(productDetailPage.productPrice).toBeVisible();
    await expect(productDetailPage.productDescription).toBeVisible();
    const priceText = await productDetailPage.productPrice.textContent();
    expect(Number(priceText?.replace('$', ''))).toBeGreaterThan(0);
  });

  test('add to cart from product detail page updates cart badge', async ({
    inventoryPage,
    productDetailPage,
  }) => {
    await inventoryPage.openProductDetail(PRODUCTS.backpack);
    await productDetailPage.addToCart();
    await expect(productDetailPage.cartBadge).toHaveText('1');
  });

  test('back to products button returns to inventory page', async ({
    page,
    inventoryPage,
    productDetailPage,
  }) => {
    await inventoryPage.openProductDetail(PRODUCTS.backpack);
    await productDetailPage.goBack();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(page.getByText('Products', { exact: true })).toBeVisible();
  });
});

// ─── CART ─────────────────────────────────────────────────────────────────────

test.describe('Cart', () => {
  test('empty cart shows no items and no badge', async ({ page, loginPage, inventoryPage, cartPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.openCart();

    await expect(cartPage.cartItems).toHaveCount(0);
    await expect(page.locator('.shopping_cart_badge')).not.toBeVisible();
  });

  test('cart contains correct product name and price after adding item', async ({
    page,
    loginPage,
    inventoryPage,
    cartPage,
  }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.openCart();

    await expect(cartPage.cartItems).toHaveCount(1);
    await expect(page.locator('.inventory_item_name').first()).toHaveText(PRODUCTS.backpack);
    const priceText = await page.locator('.inventory_item_price').first().textContent();
    expect(Number(priceText?.replace('$', ''))).toBeGreaterThan(0);
  });

  test('adding two products shows both in cart with correct count', async ({
    loginPage,
    inventoryPage,
    cartPage,
  }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.addProductToCart(PRODUCTS.bikeLight);
    await inventoryPage.openCart();

    await expect(cartPage.cartItems).toHaveCount(2);
    const names = await cartPage.getItemNames();
    expect(names).toContain(PRODUCTS.backpack);
    expect(names).toContain(PRODUCTS.bikeLight);
  });

  test('removing a product from cart clears it and removes badge', async ({
    loginPage,
    inventoryPage,
    cartPage,
    inventoryPage: inv,
  }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.openCart();
    await cartPage.removeProduct(PRODUCTS.backpack);

    await expect(cartPage.cartItems).toHaveCount(0);
    await expect(inv.cartBadge).not.toBeVisible();
  });

  test('checkout button navigates to checkout information page', async ({
    page,
    loginPage,
    inventoryPage,
    cartPage,
  }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.openCart();
    await cartPage.checkout();

    await expect(page).toHaveURL(/checkout-step-one\.html/);
    await expect(page.getByText('Checkout: Your Information', { exact: true })).toBeVisible();
  });

  test('continue shopping returns to inventory with cart preserved', async ({
    page,
    loginPage,
    inventoryPage,
    cartPage,
  }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.openCart();
    await cartPage.continueShopping();

    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.cartBadge).toHaveText('1');
  });
});
