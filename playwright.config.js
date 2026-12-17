import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  reporter: 'line',
  expect: { timeout: 3000 },
  use: { baseURL: 'http://127.0.0.1:4173/' },
  webServer: { command: 'python3 -m http.server 4173 --bind 127.0.0.1 --directory site', url: 'http://127.0.0.1:4173/', reuseExistingServer: true },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'] }, testIgnore: /assets/ },
  ],
});
