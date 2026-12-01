import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  // One retry on CI only, to absorb network blips to the hosted demo. Retried
  // passes are reported as "flaky" in the HTML report rather than hidden.
  retries: isCI ? 1 : 0,
  // The app is a static SPA with client-side auth; each test has its own browser
  // context. Verified stable with 6 workers x repeat-each=5 locally. Capped on CI
  // to stay polite to the shared demo host.
  workers: isCI ? 2 : 4,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ...(isCI ? [['github'] as const] : []),
  ],
  use: {
    baseURL: process.env.BASE_URL || 'https://create-asana-like-pr-39y5.bolt.host/',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    // Optional pause (ms) between browser actions, for demos: SLOW_MO=500. Off by default.
    launchOptions: { slowMo: Number(process.env.SLOW_MO) || 0 },
  },
  projects: [
    {
      name: 'test-data',
      testMatch: /unit[\\/].*\.spec\.ts/,
    },
    {
      name: 'chromium',
      testIgnore: /unit[\\/]/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
