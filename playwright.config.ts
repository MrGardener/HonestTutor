import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  retries: 0,
  use: {
    ...devices['Pixel 7'],
    baseURL: 'http://localhost:4173/HonestTutor/',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/HonestTutor/',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
