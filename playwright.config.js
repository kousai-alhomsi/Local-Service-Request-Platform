import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',

  use: {
    baseURL: 'http://127.0.0.1:3001',
    launchOptions: {
      channel: 'chrome',
    },
  },

  webServer: {
    command: 'npm run server',
    url: 'http://127.0.0.1:3001/api/health',
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});