import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  use: {
    browserName: 'chromium',
    baseURL: 'http://127.0.0.1:3001',
  },
  webServer: [
    {
      command: 'npm run start:backend',
      url: 'http://127.0.0.1:3031/',
      reuseExistingServer: false,
      env: {
        PORT: '3031',
        TODO_DB_PATH: resolve(
          __dirname,
          'packages/backend/data/playwright.sqlite'
        ),
      },
    },
    {
      command: 'npm run start:frontend',
      url: 'http://127.0.0.1:3001/',
      reuseExistingServer: false,
      env: {
        BROWSER: 'none',
        CI: 'true',
        PORT: '3001',
        REACT_APP_API_URL: 'http://127.0.0.1:3031',
      },
    },
  ],
  reporter: 'list',
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
});
