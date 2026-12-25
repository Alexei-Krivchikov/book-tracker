import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";

import { createTestDatabase } from "../../tests/e2e/global-setup";

export function compose(...args: string[]) {
  return execFileSync(
    "docker",
    [
      "compose",
      "--project-name",
      "book-tracker-verify",
      "--file",
      resolve(__dirname, "../compose.yaml"),
      "--file",
      resolve(__dirname, "compose.verify.yaml"),
      ...args,
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );
}

export default async function setup() {
  const database = await createTestDatabase();
  const url = new URL(database.databaseUrl);
  url.hostname = "host.docker.internal";
  Object.assign(process.env, {
    DATABASE_URL: url.href,
    JWT_SECRET: randomUUID(),
    GOOGLE_API_KEY: "",
    SITE_ADDRESS: "localhost",
    WEB_ORIGIN: "https://localhost:4443",
    HTTP_PORT: "4480",
    HTTPS_PORT: "4443",
  });

  function teardown() {
    try {
      compose("down", "--volumes");
    } finally {
      database.cleanup();
    }
  }

  try {
    compose("up", "--build", "--detach", "--wait");
  } catch (error) {
    try {
      console.error(compose("logs", "--no-color", "--tail", "80"));
    } finally {
      teardown();
    }
    throw error;
  }
  return teardown;
}
