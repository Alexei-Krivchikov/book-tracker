import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  globalSetup: "./stack.ts",
  outputDir: "../../test-results/deploy",
  reporter: "list",
  timeout: 180_000,
  use: {
    baseURL: "https://localhost:4443",
    ignoreHTTPSErrors: true,
    browserName: "chromium",
    screenshot: "only-on-failure",
  },
});
