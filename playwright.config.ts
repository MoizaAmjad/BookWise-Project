import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? "./tmp/playwright-results",
  workers: process.env.CI ? 1 : undefined,
  use: { baseURL: "http://127.0.0.1:3000", trace: "retain-on-failure" },
  webServer: process.env.PLAYWRIGHT_EXTERNAL_SERVER ? undefined : {
    command: "node node_modules/next/dist/bin/next dev --turbopack --hostname 127.0.0.1",
    url: "http://127.0.0.1:3000",
    gracefulShutdown: { signal: "SIGINT", timeout: 1000 },
    reuseExistingServer: !process.env.CI,
    env: {
      DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://test:test@127.0.0.1:5432/bookwise_test",
      AUTH_SECRET: process.env.AUTH_SECRET ?? "local-test-secret-with-at-least-32-characters",
      APP_URL: "http://127.0.0.1:3000",
    },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
