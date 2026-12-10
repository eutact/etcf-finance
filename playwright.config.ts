import { defineConfig, devices } from "@playwright/test";
const chrome = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
  ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
  : {};
export default defineConfig({
  testDir: "tests/browser",
  timeout: 120000,
  workers: 2,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:5173",
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    acceptDownloads: true,
  },
  projects: [
    {
      name: "desktop",
      use: {
        browserName: "chromium",
        viewport: { width: 1440, height: 1000 },
        launchOptions: chrome,
      },
    },
    {
      name: "tablet",
      use: {
        browserName: "chromium",
        viewport: { width: 820, height: 1180 },
        launchOptions: chrome,
      },
    },
    {
      name: "phone",
      use: {
        ...devices["iPhone 13"],
        defaultBrowserType: undefined,
        browserName: "chromium",
        launchOptions: chrome,
      },
    },
    ...(process.env.ETCF_CROSS_BROWSER === "1"
      ? [
          {
            name: "webkit",
            use: {
              browserName: "webkit" as const,
              viewport: { width: 1440, height: 1000 },
            },
          },
          {
            name: "firefox",
            use: {
              browserName: "firefox" as const,
              viewport: { width: 1440, height: 1000 },
            },
          },
        ]
      : []),
  ],
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: true,
    timeout: 30000,
  },
});
