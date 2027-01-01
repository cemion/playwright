import { defineConfig, devices } from '@playwright/test';
import fs from 'node:fs';

/**
 * Load variables from a local .env file, if it exists (Node.js 20.12+ built-in, no dotenv needed).
 * Copy .env.example to .env and adjust values for your environment.
 */
if (fs.existsSync('.env')) {
  process.loadEnvFile('.env');
}

const isCI = !!process.env.CI;

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Where screenshots, videos and traces of failed tests are stored */
  outputDir: './test-results',

  /* Max time one test can run */
  timeout: 30_000,
  /* Max time for expect() assertions to wait */
  expect: {
    timeout: 5_000,
  },

  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,
  /* Retry on CI only */
  retries: isCI ? 2 : 0,
  /* Limit workers on CI, use default (half of CPU cores) locally */
  workers: isCI ? 1 : undefined,

  /* Reporters: concise console output + HTML report (opened automatically only on failure locally) */
  reporter: [
    ['list'],
    ['html', { open: isCI ? 'never' : 'on-failure' }],
  ],

  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL used by `await page.goto('/')` */
    baseURL: process.env.BASE_URL ?? 'https://qauto.forstudy.space',
    /* Basic auth of the site under test */
    httpCredentials: {
      username: process.env.HTTP_USERNAME ?? 'guest',
      password: process.env.HTTP_PASSWORD ?? 'welcome2qauto',
    },

    /* Run headless by default; set HEADED=true in .env to see the browser */
    headless: process.env.HEADED !== 'true',
    viewport: { width: 1920, height: 1080 },
    locale: 'uk-UA',
    timezoneId: 'Europe/Kyiv',

    /* Time limits for single actions (click, fill...) and navigations */
    actionTimeout: 10_000,
    navigationTimeout: 15_000,

    /* Attribute used by page.getByTestId() */
    testIdAttribute: 'data-testid',

    /* Debug artifacts: keep them only for failed tests */
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], viewport: { width: 1920, height: 1080 } },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: { width: 1920, height: 1080 } },
    },

    /* Test against mobile viewports. */
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] },
    },
  ],
});
