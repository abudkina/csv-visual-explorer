import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/screenshots.spec.ts',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5393',
    locale: 'ru-RU',
  },
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 5393 --strictPort',
    url: 'http://127.0.0.1:5393',
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
