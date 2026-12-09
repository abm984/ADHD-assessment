import { defineConfig } from "@playwright/test";

// Locally we reuse the installed Chrome; CI installs Playwright's Chromium.
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:4173/",
    channel: process.env.CI ? undefined : "chrome",
    viewport: { width: 1100, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173/",
    reuseExistingServer: false, // always test a fresh build, never a stale server
    timeout: 120_000,
  },
});
