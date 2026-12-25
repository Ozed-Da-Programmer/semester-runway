import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so it works under any GitHub Pages address.
  base: './',
  plugins: [react()],
  // Some tests run many full simulations, which is slow on a busy laptop.
  test: { include: ['src/**/*.test.ts'], testTimeout: 30_000 },
});
