import { defineConfig, devices } from '@playwright/test';

/**
 * EduPye admin app QA suite (AUI-001..016).
 * global-setup.ts starts an isolated throwaway stack: in-memory MongoDB, the EduPye backend on :5000 with random
 * secrets and obviously fake payment details, and this admin app on :5174. Nothing real is touched.
 * Serial on purpose: specs share seeded accounts and the sign-in rate limiter is real.
 *
 * Run: npm run test:qa   (needs ../edupye-backend checked out next to this repo, and Microsoft Edge installed)
 */
export default defineConfig({
  testDir: './specs',
  outputDir: '../test-results/qa-admin/artifacts',
  globalSetup: './global-setup.ts',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  retries: 0,
  workers: 1,
  fullyParallel: false,
  reporter: [
    ['list'],
    ['json', { outputFile: '../test-results/qa-admin/results.json' }],
    ['html', { outputFolder: '../test-results/qa-admin/html', open: 'never' }],
  ],
  use: {
    baseURL: 'http://localhost:5174',
    channel: 'msedge',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Edge'], channel: 'msedge', viewport: { width: 1440, height: 900 } } }],
});
