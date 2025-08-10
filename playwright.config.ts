import { defineConfig } from '@playwright/test';

// Playwright configuration used for end‑to‑end tests.  It starts a preview
// server before running tests and ensures a fresh instance for CI.  See
// package.json script `test:e2e`.

export default defineConfig({
  testDir: 'tests/e2e',
  webServer: {
    command: 'vite preview --port 4173',
    port: 4173,
    timeout: 120000,
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: 'http://localhost:4173',
    headless: true,
  },
});