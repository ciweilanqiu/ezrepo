import { defineConfig } from '@playwright/test';

/** Browser-test configuration for reproducible ezRepo web application checks. */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  // Lets several machines share the tests of one file.
  fullyParallel: true,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://[::1]:3000',
    headless: true,
    screenshot: 'only-on-failure',
    // Expected times in the tests must not depend on the time zone of the machine.
    timezoneId: 'Europe/Berlin',
    trace: 'on-first-retry',
    viewport: { height: 900, width: 1440 },
  },
  projects: [{ name: 'chromium' }],
});
