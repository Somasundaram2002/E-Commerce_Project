import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',

  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 60000,

  reporter: 'html',

  use: {
    baseURL: 'https://www.saucedemo.com',
    headless: isCI,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    // API tests run on chromium only to avoid rate limiting from parallel browser runs
    {
      name: 'api',
      testMatch: '**/api/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    // UI tests run across all three browsers
    {
      name: 'chromium',
      testIgnore: '**/api/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      testIgnore: '**/api/**/*.spec.ts',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      testIgnore: '**/api/**/*.spec.ts',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
