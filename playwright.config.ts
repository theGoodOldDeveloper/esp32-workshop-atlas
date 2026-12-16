import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests run against the production build (standalone server) so the service worker,
 * static pages and middleware behave as in deployment. Build first: `npm run build`.
 * Uses the locally installed Chrome (channel "chrome"); set PW_CHANNEL="" to use Playwright's Chromium.
 */
const PORT = Number(process.env.E2E_PORT || 3100);
const channel = process.env.PW_CHANNEL ?? "chrome";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...(channel ? { channel } : {}),
    trace: "retain-on-failure",
    // the service worker warms ~1700 pages in the background; only the offline test needs it
    serviceWorkers: "block",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], ...(channel ? { channel } : {}), viewport: { width: 1280, height: 800 } } },
    { name: "mobile-360", use: { ...devices["Desktop Chrome"], ...(channel ? { channel } : {}), viewport: { width: 360, height: 740 }, isMobile: false, hasTouch: true } },
  ],
  webServer: {
    command: "node .next/standalone/server.js",
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT), HOSTNAME: "127.0.0.1" },
    timeout: 60_000,
  },
});
