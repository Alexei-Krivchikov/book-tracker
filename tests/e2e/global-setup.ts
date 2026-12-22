import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

type Container = {
  Id: string;
  State: { Running: boolean };
  Config: { Env: string[] };
  HostConfig: {
    PortBindings: Record<string, { HostIp: string; HostPort: string }[]> | null;
  };
};

function assertPortIsFree(host: string, port: number) {
  return new Promise<void>((done, reject) => {
    const server = createServer();
    server.once("error", (error: NodeJS.ErrnoException) => {
      reject(
        error.code === "EADDRINUSE"
          ? new Error(
              `Cannot start book-db: host port ${port} is already in use.`,
            )
          : error,
      );
    });
    server.listen({ host, port, exclusive: true }, () => {
      server.close((error) => (error ? reject(error) : done()));
    });
  });
}

export default async function setup() {
  const [container]: Container[] = JSON.parse(
    execFileSync("docker", ["inspect", "--type", "container", "book-db"], {
      encoding: "utf8",
    }),
  );
  const [binding] = container.HostConfig.PortBindings?.["5432/tcp"] ?? [];
  if (!binding?.HostPort) {
    throw new Error("book-db must publish PostgreSQL port 5432 to the host.");
  }

  const env = new Map(
    container.Config.Env.map((entry) => {
      const separator = entry.indexOf("=");
      return [entry.slice(0, separator), entry.slice(separator + 1)];
    }),
  );
  const user = env.get("POSTGRES_USER") ?? "postgres";
  const password = env.get("POSTGRES_PASSWORD");
  if (!password)
    throw new Error("book-db has no POSTGRES_PASSWORD configured.");

  const database = `book_tracker_e2e_${randomUUID().replaceAll("-", "")}`;
  const host = binding.HostIp === "::" ? "::1" : binding.HostIp || "127.0.0.1";
  const localHost = host === "0.0.0.0" ? "127.0.0.1" : host;
  const address = localHost.includes(":") ? `[${localHost}]` : localHost;
  const credentials = `${encodeURIComponent(user)}:${encodeURIComponent(password)}`;
  const databaseUrl = `postgresql://${credentials}@${address}:${binding.HostPort}/${database}`;
  const postgres = [
    "--username",
    user,
    "--maintenance-db",
    "postgres",
    database,
  ];
  let startedContainer = false;
  let createdDatabase = false;

  function cleanup() {
    try {
      if (createdDatabase) {
        execFileSync("docker", [
          "exec",
          container.Id,
          "dropdb",
          "--force",
          ...postgres,
        ]);
      }
    } finally {
      if (startedContainer) execFileSync("docker", ["stop", container.Id]);
    }
  }

  try {
    if (!container.State.Running) {
      const port = Number(binding.HostPort);
      const bindHost = binding.HostIp || "0.0.0.0";
      await assertPortIsFree(localHost, port);
      if (bindHost !== localHost) await assertPortIsFree(bindHost, port);
      execFileSync("docker", ["start", container.Id]);
      startedContainer = true;
    }

    const publishedPort = spawnSync(
      "docker",
      ["port", container.Id, "5432/tcp"],
      { stdio: "ignore" },
    );
    if (publishedPort.status !== 0) {
      throw new Error(
        "book-db is running but Docker has not published port 5432.",
      );
    }

    for (let attempt = 0; ; attempt += 1) {
      const readiness = spawnSync(
        "docker",
        [
          "exec",
          container.Id,
          "pg_isready",
          "-h",
          "127.0.0.1",
          "-U",
          user,
          "-d",
          "postgres",
        ],
        { stdio: "ignore" },
      );
      if (readiness.status === 0) break;
      if (attempt === 29)
        throw new Error("PostgreSQL in book-db did not become ready.");
      await delay(1000);
    }

    execFileSync("docker", ["exec", container.Id, "createdb", ...postgres]);
    createdDatabase = true;
    execFileSync(
      process.execPath,
      [require.resolve("prisma/build/index.js"), "migrate", "deploy"],
      {
        cwd: resolve(__dirname, "../../apps/api"),
        env: { ...process.env, DATABASE_URL: databaseUrl },
        stdio: "inherit",
      },
    );
    process.env.DATABASE_URL = databaseUrl;
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}
