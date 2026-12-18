import { defineConfig } from 'playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: 'list',
  outputDir: process.env.PW_OUTPUT_DIR ?? '/tmp/qe/daybook-playwright',
  use: {
    baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:4300',
    browserName: 'chromium',
    locale: 'en-US',
    screenshot: 'off',
    video: 'off',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'python3 -m http.server 4300 --bind 127.0.0.1 --directory public',
    url: 'http://127.0.0.1:4300',
    reuseExistingServer: !process.env.CI,
    timeout: 10_000,
  },
});
