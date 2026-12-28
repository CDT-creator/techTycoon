import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

// `--mode single` packs everything into one HTML file for the shareable preview.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    target: 'es2022',
    // The oldest browsers with everything the styles use (`:has`, container sizes, `color-mix`).
    // For older ones the packer folds lists of selectors into `:is()`, which makes rules stronger
    // than they were written, so the packed game would look different.
    cssTarget: ['chrome111', 'firefox121', 'safari16.4'],
    chunkSizeWarningLimit: 1500,
  },
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    environment: 'node',
    // Several tests walk through every year and part. On a busy machine that takes its time.
    testTimeout: 30_000,
  },
}));
