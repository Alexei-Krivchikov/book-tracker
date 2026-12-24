import { defineConfig } from "@playwright/test";

const webUrl = "http://127.0.0.1:4313";
const apiUrl = "http://127.0.0.1:4314";

export default defineConfig({
  testDir: "./tests/showcase",
  reporter: "list",
  metadata: { apiUrl },
  use: {
    baseURL: webUrl,
    browserName: "chromium",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 4313",
    cwd: "./apps/web",
    url: webUrl + "/ru/login",
    env: {
      AUTH_URL: webUrl,
      AUTH_SECRET: "public-showcase-test-only",
      NEXT_PUBLIC_API_URL: apiUrl,
    },
  },
});
