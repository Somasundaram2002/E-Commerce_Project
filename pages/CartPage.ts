import { Page, Locator } from '@playwright/test';

export class CartPage {
  readonly page: Page;
  readonly cartItems: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.cartItems = page.locator('.cart_item');
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
    this.continueShoppingButton = page.getByRole('button', { name: 'Continue Shopping' });
  }

  async getCartItemCount(): Promise<number> {
    return await this.cartItems.count();
  }

  async getItemNames(): Promise<string[]> {
    const nameLocator = this.cartItems.locator('.inventory_item_name');
    await nameLocator.first().waitFor({ state: 'visible' }).catch(() => {});
    return await nameLocator.allTextContents();
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }

  async continueShopping(): Promise<void> {
    await this.continueShoppingButton.click();
  }

  async removeProduct(productName: string): Promise<void> {
    const product = this.cartItems.filter({
      has: this.page.getByText(productName, { exact: true }),
    });
    await product.getByRole('button', { name: 'Remove' }).click();
  }

  async getItemPrices(): Promise<number[]> {
    const texts = await this.cartItems.locator('.inventory_item_price').allTextContents();
    return texts.map(p => Number(p.replace('$', '')));
  }

  async isEmpty(): Promise<boolean> {
    return (await this.cartItems.count()) === 0;
  }
}
