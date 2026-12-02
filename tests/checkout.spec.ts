import { test, expect } from '../fixtures/test';
import { USERS, PRODUCTS, CHECKOUT } from '../fixtures/test-data';
import checkoutUsers from '../fixtures/checkout-users.json';

// ─── CHECKOUT — INFORMATION ───────────────────────────────────────────────────

test.describe('Checkout - Information Validation', () => {
  test.beforeEach(async ({ loginPage, inventoryPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.openCart();
  });

  test('submitting empty form shows first name required error', async ({ cartPage, checkoutPage }) => {
    await cartPage.checkout();
    await checkoutPage.continueToOverview();

    await expect(checkoutPage.errorMessage).toContainText('First Name is required');
  });

  test('missing first name shows first name required error', async ({ cartPage, checkoutPage }) => {
    await cartPage.checkout();
    await checkoutPage.lastNameInput.fill(CHECKOUT.valid.lastName);
    await checkoutPage.postalCodeInput.fill(CHECKOUT.valid.postalCode);
    await checkoutPage.continueToOverview();

    await expect(checkoutPage.errorMessage).toContainText('First Name is required');
  });

  test('missing last name shows last name required error', async ({ cartPage, checkoutPage }) => {
    await cartPage.checkout();
    await checkoutPage.firstNameInput.fill(CHECKOUT.valid.firstName);
    await checkoutPage.postalCodeInput.fill(CHECKOUT.valid.postalCode);
    await checkoutPage.continueToOverview();

    await expect(checkoutPage.errorMessage).toContainText('Last Name is required');
  });

  test('missing postal code shows postal code required error', async ({ cartPage, checkoutPage }) => {
    await cartPage.checkout();
    await checkoutPage.firstNameInput.fill(CHECKOUT.valid.firstName);
    await checkoutPage.lastNameInput.fill(CHECKOUT.valid.lastName);
    await checkoutPage.continueToOverview();

    await expect(checkoutPage.errorMessage).toContainText('Postal Code is required');
  });

  test('cancel on information page returns to cart', async ({ page, cartPage, checkoutPage }) => {
    await cartPage.checkout();
    await checkoutPage.cancelCheckout();

    await expect(page).toHaveURL(/cart\.html/);
  });
});

// ─── CHECKOUT — OVERVIEW & PRICING ───────────────────────────────────────────

test.describe('Checkout - Overview and Pricing', () => {
  test.beforeEach(async ({ loginPage, inventoryPage, cartPage, checkoutPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.openCart();
    await cartPage.checkout();
    await checkoutPage.enterCustomerInformation(
      CHECKOUT.valid.firstName,
      CHECKOUT.valid.lastName,
      CHECKOUT.valid.postalCode
    );
    await checkoutPage.continueToOverview();
  });

  test('overview page shows correct item, subtotal, tax and total', async ({ page, checkoutPage }) => {
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    expect(await checkoutPage.getOverviewItemCount()).toBe(1);

    const subtotal = await checkoutPage.getSubtotalAmount();
    const tax = await checkoutPage.getTaxAmount();
    const total = await checkoutPage.getTotalAmount();

    expect(subtotal).toBeGreaterThan(0);
    expect(tax).toBeGreaterThan(0);
    expect(total).toBeCloseTo(subtotal + tax, 2);
  });

  test('cancel on overview returns to inventory page', async ({ page, checkoutPage }) => {
    await checkoutPage.cancelCheckout();
    await expect(page).toHaveURL(/inventory\.html/);
  });
});

// ─── CHECKOUT — MULTI-PRODUCT ─────────────────────────────────────────────────

test.describe('Checkout - Multi-Product', () => {
  test('overview shows correct count and higher total for two products', async ({
    loginPage,
    inventoryPage,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.addProductToCart(PRODUCTS.bikeLight);
    await inventoryPage.openCart();
    await cartPage.checkout();
    await checkoutPage.enterCustomerInformation(
      CHECKOUT.valid.firstName,
      CHECKOUT.valid.lastName,
      CHECKOUT.valid.postalCode
    );
    await checkoutPage.continueToOverview();

    await expect(page).toHaveURL(/checkout-step-two\.html/);
    expect(await checkoutPage.getOverviewItemCount()).toBe(2);

    const subtotal = await checkoutPage.getSubtotalAmount();
    expect(subtotal).toBeGreaterThan(29.99); // more than one item
  });
});

// ─── CHECKOUT — ORDER COMPLETION ─────────────────────────────────────────────

test.describe('Checkout - Order Completion', () => {
  test.beforeEach(async ({ loginPage, inventoryPage, cartPage, checkoutPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await inventoryPage.addProductToCart(PRODUCTS.backpack);
    await inventoryPage.openCart();
    await cartPage.checkout();
    await checkoutPage.enterCustomerInformation(
      CHECKOUT.valid.firstName,
      CHECKOUT.valid.lastName,
      CHECKOUT.valid.postalCode
    );
    await checkoutPage.continueToOverview();
    await checkoutPage.finishOrder();
  });

  test('completing order shows confirmation and thank you message', async ({ page, checkoutPage }) => {
    await expect(page).toHaveURL(/checkout-complete\.html/);
    await expect(checkoutPage.confirmationMessage).toBeVisible();
  });

  test('back home after order returns to inventory with empty cart', async ({ page, checkoutPage, inventoryPage }) => {
    await checkoutPage.backHomeButton.click();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.cartBadge).not.toBeVisible();
  });
});

// ─── CHECKOUT — DATA-DRIVEN ───────────────────────────────────────────────────

test.describe('Checkout - Data-Driven Purchase', () => {
  // Demonstrates parameterised testing with 2 representative users
  for (const user of checkoutUsers.slice(0, 2)) {
    test(`full purchase flow completes for ${user.firstName} ${user.lastName}`, async ({
      loginPage,
      inventoryPage,
      cartPage,
      checkoutPage,
      page,
    }) => {
      await loginPage.open();
      await loginPage.login(USERS.standard.username, USERS.standard.password);
      await inventoryPage.addProductToCart(PRODUCTS.backpack);
      await inventoryPage.openCart();
      await cartPage.checkout();
      await checkoutPage.enterCustomerInformation(user.firstName, user.lastName, user.postalCode);
      await checkoutPage.continueToOverview();

      await expect(page).toHaveURL(/checkout-step-two\.html/);

      await checkoutPage.finishOrder();

      await expect(page).toHaveURL(/checkout-complete\.html/);
      await expect(checkoutPage.confirmationMessage).toBeVisible();
    });
  }
});
