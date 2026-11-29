import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests (`pnpm e2e`): the built front (`vp preview`) against the
 * real API on an in-memory Postgres (server/local-pglite.ts), migrated and
 * seeded at startup. Nothing to install besides the browser
 * (`pnpm exec playwright install chromium`).
 */
const API_PORT = 3101;
const WEB_PORT = 4173;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  // One API database for all tests: each test signs in with its own account.
  workers: isCI ? 2 : undefined,
  retries: isCI ? 1 : 0,
  forbidOnly: isCI,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'vpx server/local-pglite.ts',
      url: `http://localhost:${API_PORT}/api/health`,
      env: { PORT: String(API_PORT) },
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
    {
      command: `vp build && vp preview --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_PROXY_TARGET: `http://localhost:${API_PORT}` },
      reuseExistingServer: !isCI,
      timeout: 180_000,
    },
  ],
});
