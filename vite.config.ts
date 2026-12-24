import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so it works under any GitHub Pages address.
  base: './',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
});
