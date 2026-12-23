// Browser checks of the built site (e2e/): every page at desktop and phone width, the
// accessibility checker, and the controls a visitor uses. Run `npm run build` first;
// `npm run test:browser` then serves dist/ and drives a real Chromium against it, and
// `npm run test:safari` does the same with WebKit, the engine of Safari and of every browser
// on an iPhone. Build with any PUBLIC_CUBBY_KEY in the shape of a key to test the live prices
// (e2e/site.mjs answers for Cubby). CI runs all four.
import { defineConfig, devices } from '@playwright/test'

// Astro's preview port. Locally a preview that is already running is reused (Astro
// refuses to start a second one); in CI the tests start their own.
const PORT = 4321

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
    { name: 'safari', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
    { name: 'iphone', use: { ...devices['iPhone 13'] } },
  ],
  webServer: {
    command: `npx astro preview --port ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
})
