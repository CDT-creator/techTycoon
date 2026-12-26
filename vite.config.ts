import { defineConfig } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';

// Vite configuration. We enable TypeScript path resolution and leave
// the remainder to Vite's sensible defaults. See README for details.
export default defineConfig({
  plugins: [tsconfigPaths()],
  build: {
    sourcemap: true,
    target: 'esnext'
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/unit/**/*.test.ts'],
    exclude: ['tests/e2e/**/*.test.ts']
  }
});