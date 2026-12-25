import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // iPhone profiles run on WebKit
    { name: "iphone", use: { ...devices["iPhone 13"] } },
  ],
  webServer: {
    // The newsletter form talks to a stand-in for Kit (e2e/kit-stub.mjs), never to the real list.
    command: `pnpm build && KIT_API_KEY=test KIT_FORM_ID=1 NODE_OPTIONS="--import ./e2e/kit-stub.mjs" pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
