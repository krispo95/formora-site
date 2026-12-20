import { defineConfig, devices } from '@playwright/test';

const PORT = 4330;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}/formora-site/`,
    acceptDownloads: true,
    trace: 'retain-on-failure',
  },
  // The viewports the spec names: two iPhones in WebKit (Safari's engine),
  // a tablet and a desktop in Chromium.
  projects: [
    { name: 'iphone-390', use: { ...devices['iPhone 13'] } },
    { name: 'iphone-430', use: { ...devices['iPhone 15 Pro Max'] } },
    { name: 'tablet-768', use: { browserName: 'chromium', viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: 'desktop-1440', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `node scripts/serve-dist.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/formora-site/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
