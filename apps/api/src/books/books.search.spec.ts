import { HttpModule } from "@nestjs/axios";
import { INestApplication, Logger } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import nock from "nock";
import request from "supertest";
import { App } from "supertest/types";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PrismaService } from "../prisma/prisma.service";
import { BooksController } from "./books.controller";
import { BooksService } from "./books.service";
import {
  CATALOG_TIMEOUTS,
  CatalogTimeouts,
  DEFAULT_CATALOG_TIMEOUTS,
} from "./catalog/catalog-timeouts";

const GOOGLE_BOOKS_URL = "https://www.googleapis.com";
const SECRET_KEY = "test-google-api-key-8f3a";
const GOOGLE_RESPONSE_BODY = "sensitive-google-response-body";

type LoggerSpies = {
  log: jest.SpyInstance;
  warn: jest.SpyInstance;
  error: jest.SpyInstance;
  debug: jest.SpyInstance;
};

function captureLogs(): { spies: LoggerSpies; messages: () => string[] } {
  const spies: LoggerSpies = {
    log: jest
      .spyOn(Logger.prototype, "log")
      .mockImplementation(() => undefined),
    warn: jest
      .spyOn(Logger.prototype, "warn")
      .mockImplementation(() => undefined),
    error: jest
      .spyOn(Logger.prototype, "error")
      .mockImplementation(() => undefined),
    debug: jest
      .spyOn(Logger.prototype, "debug")
      .mockImplementation(() => undefined),
  };

  return {
    spies,
    messages: () =>
      Object.values(spies).flatMap((spy) =>
        spy.mock.calls.map((call: unknown[]) => call.join(" ")),
      ),
  };
}

function parseAttemptLogs(messages: string[]): Record<string, unknown>[] {
  return messages.flatMap((message) => {
    try {
      const parsed = JSON.parse(message) as unknown;
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        (parsed as Record<string, unknown>).event === "catalog_attempt"
      ) {
        return [parsed as Record<string, unknown>];
      }
      return [];
    } catch {
      return [];
    }
  });
}

describe("GET /books/search safe foundation", () => {
  let app: INestApplication<App>;
  let prismaFindMany: jest.Mock;
  let logs: ReturnType<typeof captureLogs>;
  let previousGoogleKey: string | undefined;
  const timeouts: CatalogTimeouts = { googleBooksMs: 50, openLibraryMs: 50 };

  beforeEach(async () => {
    previousGoogleKey = process.env.GOOGLE_API_KEY;
    delete process.env.GOOGLE_API_KEY;

    nock.cleanAll();
    nock.disableNetConnect();
    nock.enableNetConnect(/^(localhost|127\.0\.0\.1)(:\d+)?$/);

    logs = captureLogs();
    prismaFindMany = jest.fn().mockResolvedValue([]);

    const module = await Test.createTestingModule({
      imports: [HttpModule],
      controllers: [BooksController],
      providers: [
        BooksService,
        { provide: CATALOG_TIMEOUTS, useValue: timeouts },
        {
          provide: PrismaService,
          useValue: { userBook: { findMany: prismaFindMany } },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication({ logger: false });
    await app.init();
    for (const spy of Object.values(logs.spies)) {
      spy.mockClear();
    }
  });

  afterEach(async () => {
    nock.abortPendingRequests();
    await app?.close();
    jest.restoreAllMocks();
    nock.cleanAll();
    nock.enableNetConnect();
    if (previousGoogleKey === undefined) {
      delete process.env.GOOGLE_API_KEY;
    } else {
      process.env.GOOGLE_API_KEY = previousGoogleKey;
    }
  });

  it("defines explicit timeouts for both catalogs", () => {
    expect(DEFAULT_CATALOG_TIMEOUTS).toEqual({
      googleBooksMs: 5_000,
      openLibraryMs: 8_000,
    });
  });

  it("sends the server-side key and keeps the key and URL out of logs and response", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    const scope = nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(
        (query) =>
          query.q === "Дюна" &&
          query.maxResults === "10" &&
          query.langRestrict === "ru" &&
          query.key === SECRET_KEY,
      )
      .reply(200, {
        totalItems: 1,
        items: [
          {
            id: "google-volume-1",
            volumeInfo: {
              title: "Дюна",
              authors: ["Фрэнк Герберт"],
              description: "Описание",
              cover: "https://books.google.com/cover.jpg",
              publishedDate: "1965",
            },
          },
        ],
      });

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(200);

    expect(scope.isDone()).toBe(true);
    expect(response.body).toEqual([
      {
        externalId: "google-volume-1",
        title: "Дюна",
        authors: ["Фрэнк Герберт"],
        description: "Описание",
        publishedDate: "1965",
        isAdded: false,
      },
    ]);

    const serializedLogs = logs.messages().join("\n");
    expect(serializedLogs).not.toContain(SECRET_KEY);
    expect(serializedLogs).not.toContain(GOOGLE_BOOKS_URL);
    expect(JSON.stringify(response.body)).not.toContain(SECRET_KEY);
    expect(JSON.stringify(response.body)).not.toContain(GOOGLE_BOOKS_URL);
    expect(logs.spies.warn).not.toHaveBeenCalled();

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      event: "catalog_attempt",
      catalog: "google_books",
      outcome: "success",
      httpStatus: 200,
      resultCount: 1,
    });
    expect(typeof attempts[0].durationMs).toBe("number");
  });

  it("warns without the value when GOOGLE_API_KEY is missing", async () => {
    const scope = nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query((query) => !("key" in query) && query.q === "Солярис")
      .reply(200, {
        totalItems: 1,
        items: [
          {
            id: "solaris",
            volumeInfo: { title: "Солярис", authors: ["Станислав Лем"] },
          },
        ],
      });

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Солярис" })
      .expect(200);

    expect(scope.isDone()).toBe(true);
    expect(response.body).toHaveLength(1);

    const warnings = logs.spies.warn.mock.calls
      .map((call: unknown[]) => call.join(" "))
      .join("\n");
    expect(warnings).toContain("GOOGLE_API_KEY");
    expect(warnings).toMatch(/not set|missing|without/i);

    const serializedLogs = logs.messages().join("\n");
    expect(serializedLogs).not.toContain(SECRET_KEY);
    expect(serializedLogs).not.toContain(GOOGLE_BOOKS_URL);
  });

  it("logs a classified catalog failure without leaking the URL, key, or response body", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    const scope = nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(429, {
        error: {
          message: `${GOOGLE_RESPONSE_BODY} ${SECRET_KEY}`,
        },
      });

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(502);

    expect(scope.isDone()).toBe(true);

    const serializedLogs = logs.messages().join("\n");
    expect(serializedLogs).not.toContain(SECRET_KEY);
    expect(serializedLogs).not.toContain(GOOGLE_BOOKS_URL);
    expect(serializedLogs).not.toContain(GOOGLE_RESPONSE_BODY);
    expect(JSON.stringify(response.body)).not.toContain(SECRET_KEY);
    expect(JSON.stringify(response.body)).not.toContain(GOOGLE_BOOKS_URL);
    expect(JSON.stringify(response.body)).not.toContain(GOOGLE_RESPONSE_BODY);
    expect(prismaFindMany).not.toHaveBeenCalled();

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      catalog: "google_books",
      outcome: "failure",
      failureType: "http",
      httpStatus: 429,
      resultCount: 0,
    });
    expect(typeof attempts[0].durationMs).toBe("number");
  });

  it("aborts a slow catalog request at the configured timeout", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .delay(1_000)
      .reply(200, { totalItems: 0 });

    const startedAt = Date.now();
    await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Медленная книга" })
      .expect(502);
    const elapsed = Date.now() - startedAt;

    expect(elapsed).toBeLessThan(800);

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      catalog: "google_books",
      outcome: "failure",
      failureType: "timeout",
      resultCount: 0,
    });
    expect(typeof attempts[0].durationMs).toBe("number");
  });

  it("classifies a network error without logging raw error details", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .replyWithError(
        Object.assign(
          new Error(
            `connect ECONNREFUSED ${GOOGLE_BOOKS_URL}?key=${SECRET_KEY}`,
          ),
          { code: "ECONNREFUSED" },
        ),
      );

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(502);

    const serializedLogs = logs.messages().join("\n");
    expect(serializedLogs).not.toContain(SECRET_KEY);
    expect(serializedLogs).not.toContain(GOOGLE_BOOKS_URL);
    expect(serializedLogs).not.toContain(GOOGLE_RESPONSE_BODY);
    expect(JSON.stringify(response.body)).not.toContain(GOOGLE_RESPONSE_BODY);

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toEqual([
      expect.objectContaining({
        catalog: "google_books",
        outcome: "failure",
        failureType: "network",
        resultCount: 0,
      }),
    ]);
  });

  it("classifies an invalid catalog response", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(200, { unexpected: "not a catalog response" });

    await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(502);

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toEqual([
      expect.objectContaining({
        catalog: "google_books",
        outcome: "failure",
        failureType: "invalid_response",
        resultCount: 0,
      }),
    ]);
  });

  it("returns 500 for a database error instead of masking it as a catalog failure", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(200, {
        totalItems: 1,
        items: [
          {
            id: "solaris",
            volumeInfo: { title: "Солярис", authors: ["Станислав Лем"] },
          },
        ],
      });
    prismaFindMany.mockRejectedValue(
      new Error(`database unavailable at ${SECRET_KEY}`),
    );

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Солярис" })
      .expect(500);

    expect(JSON.stringify(response.body)).not.toContain(SECRET_KEY);
    expect(JSON.stringify(response.body)).not.toMatch(/database unavailable/i);

    const messages = logs.messages();
    expect(messages.join("\n")).toMatch(/database/i);
    expect(messages.join("\n")).not.toContain(SECRET_KEY);

    const attempts = parseAttemptLogs(messages);
    expect(attempts).toEqual([
      expect.objectContaining({
        catalog: "google_books",
        outcome: "success",
        httpStatus: 200,
        resultCount: 1,
      }),
    ]);
  });

  it("returns an empty list without querying the database when the catalog finds nothing", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(200, { totalItems: 0 });

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Нет совпадений" })
      .expect(200);

    expect(response.body).toEqual([]);
    expect(prismaFindMany).not.toHaveBeenCalled();

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toEqual([
      expect.objectContaining({
        catalog: "google_books",
        outcome: "success",
        httpStatus: 200,
        resultCount: 0,
      }),
    ]);
  });
});
