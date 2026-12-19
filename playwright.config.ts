import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 8788);
const baseURL = `http://127.0.0.1:${port}`;
// A mid-range Android phone in Chrome, and the same phone inside Facebook's in-app browser.
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const FB_UA = `${ANDROID_UA} [FBAN/EMA;FBLC/vi_VN;FBAV/489.0.0.10.109;]`;
const phone = { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
// Where Chromium is preinstalled (some CI and cloud machines), point at it instead of downloading.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, locale: 'vi-VN', trace: 'off', launchOptions: { executablePath } },
  projects: [
    { name: 'mobile', use: { ...devices['Desktop Chrome'], ...phone, userAgent: ANDROID_UA } },
    { name: 'facebook', use: { ...devices['Desktop Chrome'], ...phone, userAgent: FB_UA }, testMatch: /sticky\.spec\.ts/ },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } }, testMatch: /(a11y|layout|links|cms)\.spec\.ts/ },
  ],
  webServer: {
    command: 'node scripts/e2e-server.mjs',
    url: `${baseURL}/`,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
