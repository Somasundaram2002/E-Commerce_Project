import { Page, Locator } from '@playwright/test';

export class CheckoutPage {
  readonly page: Page;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly finishButton: Locator;
  readonly errorMessage: Locator;
  readonly confirmationMessage: Locator;
  readonly overviewItems: Locator;
  readonly summarySubtotal: Locator;
  readonly summaryTax: Locator;
  readonly summaryTotal: Locator;
  readonly backHomeButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.firstNameInput = page.getByPlaceholder('First Name');
    this.lastNameInput = page.getByPlaceholder('Last Name');
    this.postalCodeInput = page.getByPlaceholder('Zip/Postal Code');
    this.continueButton = page.getByRole('button', { name: 'Continue' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
    this.finishButton = page.getByRole('button', { name: 'Finish' });
    this.errorMessage = page.locator('[data-test="error"]');
    this.confirmationMessage = page.getByText('Thank you for your order!', { exact: true });
    this.overviewItems = page.locator('.cart_item');
    this.summarySubtotal = page.locator('.summary_subtotal_label');
    this.summaryTax = page.locator('.summary_tax_label');
    this.summaryTotal = page.locator('.summary_total_label');
    this.backHomeButton = page.getByRole('button', { name: 'Back Home' });
  }

  async enterCustomerInformation(firstName: string, lastName: string, postalCode: string): Promise<void> {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
  }

  async continueToOverview(): Promise<void> {
    await this.continueButton.click();
    await Promise.race([
      this.page.waitForURL(/checkout-step-two\.html/, { timeout: 20000 }).catch(() => {}),
      this.errorMessage.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}),
    ]);
  }

  async cancelCheckout(): Promise<void> {
    await this.cancelButton.click();
  }

  async finishOrder(): Promise<void> {
    await this.finishButton.click();
    await this.page.waitForURL(/checkout-complete\.html/, { timeout: 15000 });
  }

  async getOverviewItemCount(): Promise<number> {
    await this.page.waitForURL(/checkout-step-two\.html/, { timeout: 10000 }).catch(() => {});
    await this.overviewItems.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    return await this.overviewItems.count();
  }

  private parseAmount(text: string | null): number {
    return Number((text ?? '').replace(/[^0-9.]/g, ''));
  }

  async getSubtotalAmount(): Promise<number> {
    return this.parseAmount(await this.summarySubtotal.textContent());
  }

  async getTaxAmount(): Promise<number> {
    return this.parseAmount(await this.summaryTax.textContent());
  }

  async getTotalAmount(): Promise<number> {
    return this.parseAmount(await this.summaryTotal.textContent());
  }
}
