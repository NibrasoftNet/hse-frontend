import { defineConfig } from '@playwright/test';

/**
 * The workspace runs three frontends, each on its own port.
 *
 * The journeys live next to each other so they share one Playwright
 * installation and one set of helpers, and every project points at the
 * frontend it drives.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  use: {
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'super-admin',
      testIgnore: /contractor\.spec\.ts$/,
      use: { baseURL: 'http://localhost:4002' },
    },
    {
      name: 'contractor',
      testMatch: /contractor\.spec\.ts$/,
      use: { baseURL: 'http://localhost:4004' },
    },
  ],
});
