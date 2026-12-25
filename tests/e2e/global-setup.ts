import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:net";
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

function connectionHost(host: string) {
  if (host === "::") return "::1";
  return !host || host === "0.0.0.0" ? "127.0.0.1" : host;
}

function listen(host: string, port: number, conflictMessage: string) {
  return new Promise<Server>((done, reject) => {
    const server = createServer((socket) => socket.destroy());
    server.once("error", (error: NodeJS.ErrnoException) => {
      reject(error.code === "EADDRINUSE" ? new Error(conflictMessage) : error);
    });
    server.listen({ host, port, exclusive: true }, () => done(server));
  });
}

function close(server: Server) {
  return new Promise<void>((done, reject) => {
    server.close((error) => (error ? reject(error) : done()));
  });
}

async function assertPortIsFree(host: string, port: number) {
  const server = await listen(
    host,
    port,
    `Cannot start book-db: host port ${port} is already in use.`,
  );
  await close(server);
}

export async function createTestDatabase(
  prepare?: (databaseUrl: string) => void,
) {
  const [container]: Container[] = JSON.parse(
    execFileSync("docker", ["inspect", "--type", "container", "book-db"], {
      encoding: "utf8",
    }),
  );
  const bindings = container.HostConfig.PortBindings?.["5432/tcp"] ?? [];
  const binding = bindings.find(({ HostPort }) => HostPort);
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
  const localHost = connectionHost(binding.HostIp);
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
      for (const { HostIp, HostPort } of bindings) {
        if (!HostPort) continue;
        const port = Number(HostPort);
        const bindHost = HostIp || "0.0.0.0";
        const host = connectionHost(HostIp);
        await assertPortIsFree(host, port);
        if (bindHost !== host) await assertPortIsFree(bindHost, port);
      }

      const running = execFileSync(
        "docker",
        ["inspect", "--format", "{{.State.Running}}", container.Id],
        { encoding: "utf8" },
      ).trim();
      if (running === "false") {
        execFileSync("docker", ["start", container.Id]);
        startedContainer = true;
      }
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
    prepare?.(databaseUrl);
    return { databaseUrl, cleanup };
  } catch (error) {
    try {
      cleanup();
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "E2E database setup and cleanup both failed.",
      );
    }
    throw error;
  }
}

async function prepareDatabase() {
  const { databaseUrl, cleanup } = await createTestDatabase((url) => {
    execFileSync(
      process.execPath,
      [require.resolve("prisma/build/index.js"), "migrate", "deploy"],
      {
        cwd: resolve(__dirname, "../../apps/api"),
        env: { ...process.env, DATABASE_URL: url },
        stdio: "inherit",
      },
    );
  });
  process.env.DATABASE_URL = databaseUrl;
  return cleanup;
}

export default async function setup() {
  const lock = await listen(
    "127.0.0.1",
    4312,
    "Cannot run Book Tracker E2E: lock port 4312 is already in use.",
  );
  lock.unref();
  try {
    const cleanup = await prepareDatabase();
    return async () => {
      try {
        cleanup();
      } finally {
        await close(lock);
      }
    };
  } catch (error) {
    await close(lock);
    throw error;
  }
}
