import { defineConfig } from '@playwright/test';

const port = Number(process.env.PORT ?? 4173);

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // The 3D is drawn by the processor here, so more pages at once only slow each other down.
  workers: 2,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    // A phone held sideways, the way the game is played.
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      // Software WebGL, so the 3D also runs on machines without a GPU.
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  webServer: {
    command: `npm run build && npx vite preview --port ${port} --strictPort`,
    port,
    // `PORT=5173 npm run test:e2e` tries the game that `npm run dev` is already serving.
    reuseExistingServer: !process.env.CI,
  },
});
