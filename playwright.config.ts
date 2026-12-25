import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4199', channel: 'chrome' },
  webServer: { command: 'npm run build && npm run preview -- --port 4199 --strictPort --bypass-lock', port: 4199, timeout: 120_000 },
  projects: [
    { name: 'phone', use: { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true } },
    { name: 'laptop', use: { viewport: { width: 1280, height: 720 } } },
  ],
});
