import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  reporter: 'line',
  expect: { timeout: 3000 },
  use: { baseURL: 'http://127.0.0.1:4174/' },
  webServer: { command: 'node tools/build.mjs && node tools/serve.mjs 4174', url: 'http://127.0.0.1:4174/', reuseExistingServer: false },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'] }, testIgnore: /assets/ },
  ],
});
