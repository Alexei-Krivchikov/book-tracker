import { randomUUID } from "node:crypto";
import { defineConfig } from "@playwright/test";

const webUrl = "http://127.0.0.1:4310";
const apiUrl = "http://127.0.0.1:4311";
const secondWebUrl = "http://127.0.0.1:4313";

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/e2e/global-setup.ts",
  reporter: "list",
  metadata: { apiUrl, secondWebUrl },
  use: {
    baseURL: webUrl,
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      webServer: [
        {
          name: "API",
          command:
            "npm run build:api && node --require ./tests/e2e/catalogs.cjs apps/api/dist/src/main.js",
          url: `${apiUrl}/health`,
          reuseExistingServer: false,
          env: {
            JWT_SECRET: randomUUID(),
            GOOGLE_API_KEY: "",
            UI_URL: webUrl,
            PORT: new URL(apiUrl).port,
          },
        },
        {
          name: "Web",
          command: "npm run dev -- --hostname 127.0.0.1 --port 4310",
          cwd: "./apps/web",
          url: `${webUrl}/ru/login`,
          reuseExistingServer: false,
          env: {
            API_URL: apiUrl,
            NEXT_DIST_DIR: ".next-e2e",
          },
        },
        {
          name: "Second web",
          command: "npm run dev -- --hostname 127.0.0.1 --port 4313",
          cwd: "./apps/web",
          url: `${secondWebUrl}/ru/login`,
          reuseExistingServer: false,
          env: {
            API_URL: apiUrl,
            NEXT_DIST_DIR: ".next-e2e-second",
          },
        },
      ],
    },
  ],
});
