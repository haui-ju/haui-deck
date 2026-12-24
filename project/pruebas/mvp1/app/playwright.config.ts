import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 15_000,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:5199', headless: true, locale: 'es-ES' },
  webServer: { command: 'pnpm dev', port: 5199, reuseExistingServer: true },
});
