import { ExecutionContext, INestApplication, Logger } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Request } from "express";
import nock from "nock";
import request from "supertest";
import { App } from "supertest/types";
import { ReaderAuthGuard } from "../../auth/reader-auth.guard";
import { PrismaService } from "../../prisma/prisma.service";
import { configureHttpErrors } from "../../common/http-errors/configure-http-errors";
import {
  CATALOG_TIMEOUTS,
  DEFAULT_CATALOG_TIMEOUTS,
  type CatalogTimeouts,
} from "../catalog";
import { BookSearchModule } from "./book-search.module";

const GOOGLE_BOOKS_URL = "https://www.googleapis.com";
const OPEN_LIBRARY_URL = "https://openlibrary.org";
const SECRET_KEY = "test-google-api-key-8f3a";
const GOOGLE_RESPONSE_BODY = "sensitive-google-response-body";
const OPEN_LIBRARY_RESPONSE_BODY = "sensitive-open-library-response-body";

const DUNE_DOC = {
  key: "/works/OL893414W",
  title: "Дюна",
  author_name: ["Фрэнк Герберт"],
  cover_i: 15202650,
  first_publish_year: 1965,
};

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

function openLibrarySuccess(query: string, docs: unknown[]) {
  return nock(OPEN_LIBRARY_URL)
    .get("/search.json")
    .matchHeader("user-agent", /^BookTracker\//)
    .query(
      (params) =>
        params.q === query &&
        params.limit === "10" &&
        params.lang === "ru" &&
        typeof params.fields === "string",
    )
    .reply(200, { numFound: docs.length, docs });
}

function googleSuccess(items: unknown[]) {
  return { totalItems: items.length, items };
}

function expectAttempt(
  attempt: Record<string, unknown> | undefined,
  expected: Record<string, unknown>,
) {
  expect(attempt).toMatchObject(expected);
  expect(typeof attempt?.durationMs).toBe("number");
}

describe("GET /books/search catalog fallback", () => {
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
      imports: [BookSearchModule],
    })
      .overrideProvider(CATALOG_TIMEOUTS)
      .useValue(timeouts)
      .overrideProvider(PrismaService)
      .useValue({ userBook: { findMany: prismaFindMany } })
      .overrideGuard(ReaderAuthGuard)
      .useValue({
        canActivate(context: ExecutionContext) {
          const request = context
            .switchToHttp()
            .getRequest<Request & { user?: { userId: string } }>();
          const userId = request.headers["x-test-reader"];
          request.user = {
            userId: typeof userId === "string" ? userId : "reader",
          };
          return true;
        },
      })
      .compile();

    app = module.createNestApplication({ logger: false });
    configureHttpErrors(app);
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

  it("returns Google Books results with the server-side key and does not call Open Library", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    const googleScope = nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(
        (query) =>
          query.q === "Дюна" &&
          query.maxResults === "10" &&
          query.langRestrict === "ru" &&
          query.key === SECRET_KEY,
      )
      .reply(
        200,
        googleSuccess([
          {
            id: "google-volume-1",
            volumeInfo: {
              title: "Дюна",
              authors: ["Фрэнк Герберт"],
              description: "Описание",
              imageLinks: { thumbnail: "https://books.google.com/cover.jpg" },
              publishedDate: "1965",
            },
          },
        ]),
      );
    const openLibraryScope = openLibrarySuccess("Дюна", [DUNE_DOC]);

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(200);

    expect(googleScope.isDone()).toBe(true);
    expect(openLibraryScope.isDone()).toBe(false);
    expect(response.body).toEqual([
      {
        externalId: "google-volume-1",
        title: "Дюна",
        authors: ["Фрэнк Герберт"],
        description: "Описание",
        cover: "https://books.google.com/cover.jpg",
        publishedDate: "1965",
        isAdded: false,
      },
    ]);
    expect(prismaFindMany).toHaveBeenCalledWith({
      where: { userId: "reader" },
      select: { externalId: true },
    });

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
      .reply(
        200,
        googleSuccess([
          {
            id: "solaris",
            volumeInfo: { title: "Солярис", authors: ["Станислав Лем"] },
          },
        ]),
      );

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

  it("keeps search available through Open Library when GOOGLE_API_KEY is missing and Google fails", async () => {
    const googleScope = nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query((query) => !("key" in query) && query.q === "Дюна")
      .reply(429, { error: { message: GOOGLE_RESPONSE_BODY } });
    const openLibraryScope = openLibrarySuccess("Дюна", [DUNE_DOC]);

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(200);

    expect(googleScope.isDone()).toBe(true);
    expect(openLibraryScope.isDone()).toBe(true);
    expect(response.body).toEqual([
      {
        externalId: "openlibrary:/works/OL893414W",
        title: "Дюна",
        authors: ["Фрэнк Герберт"],
        cover: "https://covers.openlibrary.org/b/id/15202650-M.jpg",
        publishedDate: "1965",
        isAdded: false,
      },
    ]);

    const warnings = logs.spies.warn.mock.calls
      .map((call: unknown[]) => call.join(" "))
      .join("\n");
    expect(warnings).toContain("GOOGLE_API_KEY");
    expect(warnings).toMatch(/not set|missing|without/i);

    const serializedLogs = logs.messages().join("\n");
    expect(serializedLogs).not.toContain(SECRET_KEY);
    expect(serializedLogs).not.toContain(GOOGLE_BOOKS_URL);
    expect(serializedLogs).not.toContain(OPEN_LIBRARY_URL);
  });

  it("falls back to Open Library when Google Books returns 429", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    const googleScope = nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query((query) => query.q === "Дюна" && query.key === SECRET_KEY)
      .reply(429, {
        error: { message: `${GOOGLE_RESPONSE_BODY} ${SECRET_KEY}` },
      });
    const openLibraryScope = openLibrarySuccess("Дюна", [DUNE_DOC]);

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(200);

    expect(googleScope.isDone()).toBe(true);
    expect(openLibraryScope.isDone()).toBe(true);
    expect(response.body).toEqual([
      {
        externalId: "openlibrary:/works/OL893414W",
        title: "Дюна",
        authors: ["Фрэнк Герберт"],
        cover: "https://covers.openlibrary.org/b/id/15202650-M.jpg",
        publishedDate: "1965",
        isAdded: false,
      },
    ]);

    const serializedLogs = logs.messages().join("\n");
    expect(serializedLogs).not.toContain(SECRET_KEY);
    expect(serializedLogs).not.toContain(GOOGLE_RESPONSE_BODY);
    expect(serializedLogs).not.toContain(GOOGLE_BOOKS_URL);
    expect(serializedLogs).not.toContain(OPEN_LIBRARY_URL);
    expect(serializedLogs).not.toContain("https://covers.openlibrary.org");

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(2);
    expectAttempt(attempts[0], {
      catalog: "google_books",
      outcome: "failure",
      failureType: "http",
      httpStatus: 429,
      resultCount: 0,
    });
    expectAttempt(attempts[1], {
      catalog: "open_library",
      outcome: "success",
      httpStatus: 200,
      resultCount: 1,
    });
  });

  it.each([500, 503, 403, 404])(
    "falls back to Open Library when Google Books returns %i",
    async (status) => {
      process.env.GOOGLE_API_KEY = SECRET_KEY;
      nock(GOOGLE_BOOKS_URL)
        .get("/books/v1/volumes")
        .query(true)
        .reply(status, { error: { message: GOOGLE_RESPONSE_BODY } });
      const openLibraryScope = openLibrarySuccess("Дюна", [DUNE_DOC]);

      const response = await request(app.getHttpServer())
        .get("/books/search")
        .query({ q: "Дюна" })
        .expect(200);

      expect(openLibraryScope.isDone()).toBe(true);
      expect(response.body).toEqual([
        expect.objectContaining({
          externalId: "openlibrary:/works/OL893414W",
          title: "Дюна",
        }),
      ]);

      const attempts = parseAttemptLogs(logs.messages());
      expect(attempts).toHaveLength(2);
      expectAttempt(attempts[0], {
        catalog: "google_books",
        outcome: "failure",
        failureType: "http",
        httpStatus: status,
        resultCount: 0,
      });
      expectAttempt(attempts[1], {
        catalog: "open_library",
        outcome: "success",
        httpStatus: 200,
        resultCount: 1,
      });
    },
  );

  it("falls back to Open Library when Google Books times out", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .delay(1_000)
      .reply(200, googleSuccess([]));
    const openLibraryScope = openLibrarySuccess("Медленная книга", [DUNE_DOC]);

    const startedAt = Date.now();
    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Медленная книга" })
      .expect(200);
    const elapsed = Date.now() - startedAt;

    expect(elapsed).toBeLessThan(800);
    expect(openLibraryScope.isDone()).toBe(true);
    expect(response.body).toEqual([
      expect.objectContaining({ externalId: "openlibrary:/works/OL893414W" }),
    ]);

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(2);
    expectAttempt(attempts[0], {
      catalog: "google_books",
      outcome: "failure",
      failureType: "timeout",
      resultCount: 0,
    });
    expectAttempt(attempts[1], {
      catalog: "open_library",
      outcome: "success",
      resultCount: 1,
    });
  });

  it("falls back to Open Library when Google Books has a network error", async () => {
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
    const openLibraryScope = openLibrarySuccess("Дюна", [DUNE_DOC]);

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(200);

    expect(openLibraryScope.isDone()).toBe(true);
    expect(response.body).toEqual([
      expect.objectContaining({ externalId: "openlibrary:/works/OL893414W" }),
    ]);

    const serializedLogs = logs.messages().join("\n");
    expect(serializedLogs).not.toContain(SECRET_KEY);
    expect(serializedLogs).not.toContain(GOOGLE_BOOKS_URL);

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(2);
    expectAttempt(attempts[0], {
      catalog: "google_books",
      outcome: "failure",
      failureType: "network",
      resultCount: 0,
    });
    expectAttempt(attempts[1], {
      catalog: "open_library",
      outcome: "success",
      resultCount: 1,
    });
  });

  it("falls back to Open Library when Google Books returns an invalid response", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(200, { unexpected: "not a catalog response" });
    const openLibraryScope = openLibrarySuccess("Дюна", [DUNE_DOC]);

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(200);

    expect(openLibraryScope.isDone()).toBe(true);
    expect(response.body).toEqual([
      expect.objectContaining({ externalId: "openlibrary:/works/OL893414W" }),
    ]);

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(2);
    expectAttempt(attempts[0], {
      catalog: "google_books",
      outcome: "failure",
      failureType: "invalid_response",
      resultCount: 0,
    });
    expectAttempt(attempts[1], {
      catalog: "open_library",
      outcome: "success",
      resultCount: 1,
    });
  });

  it("does not call Open Library when Google Books returns an empty list", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(200, { totalItems: 0 });
    const openLibraryScope = openLibrarySuccess("Нет совпадений", [DUNE_DOC]);

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Нет совпадений" })
      .expect(200);

    expect(response.body).toEqual([]);
    expect(openLibraryScope.isDone()).toBe(false);
    expect(prismaFindMany).not.toHaveBeenCalled();

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(1);
    expectAttempt(attempts[0], {
      catalog: "google_books",
      outcome: "success",
      httpStatus: 200,
      resultCount: 0,
    });
  });

  it("returns an empty list when Open Library has no matches after Google fails", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(429, { error: { message: GOOGLE_RESPONSE_BODY } });
    const openLibraryScope = openLibrarySuccess("Нет совпадений", []);

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Нет совпадений" })
      .expect(200);

    expect(response.body).toEqual([]);
    expect(openLibraryScope.isDone()).toBe(true);
    expect(prismaFindMany).not.toHaveBeenCalled();

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(2);
    expectAttempt(attempts[1], {
      catalog: "open_library",
      outcome: "success",
      httpStatus: 200,
      resultCount: 0,
    });
  });

  it("maps Open Library results and skips invalid and duplicate records", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(429, { error: { message: GOOGLE_RESPONSE_BODY } });
    const openLibraryScope = openLibrarySuccess("Дюна", [
      null,
      { title: "Без ключа" },
      { key: "/works/OL_BLANK_W", title: "   " },
      {
        key: "/works/OL3W",
        title: "Дюна",
        author_name: ["Фрэнк Герберт"],
        cover_i: 15202650,
        first_publish_year: 1965,
        description: "Описание книги",
      },
      {
        key: "/works/OL3W",
        title: "Дубль",
        author_name: ["Другой автор"],
        cover_i: 999,
        first_publish_year: 2001,
      },
      {
        key: "/works/OL4W",
        title: "Без автора",
        author_name: "не массив",
        cover_i: "not-a-number",
      },
    ]);

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(200);

    expect(openLibraryScope.isDone()).toBe(true);
    expect(response.body).toEqual([
      {
        externalId: "openlibrary:/works/OL3W",
        title: "Дюна",
        authors: ["Фрэнк Герберт"],
        cover: "https://covers.openlibrary.org/b/id/15202650-M.jpg",
        publishedDate: "1965",
        description: "Описание книги",
        isAdded: false,
      },
      {
        externalId: "openlibrary:/works/OL4W",
        title: "Без автора",
        authors: [],
        isAdded: false,
      },
    ]);
  });

  it("marks Open Library results by exact prefixed identifier", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(429, { error: { message: GOOGLE_RESPONSE_BODY } });
    openLibrarySuccess("Дюна", [
      {
        key: "/works/OL3W",
        title: "Дюна",
        author_name: ["Фрэнк Герберт"],
      },
      { key: "/works/OL4W", title: "Другая книга" },
    ]);
    prismaFindMany.mockResolvedValue([
      { externalId: "openlibrary:/works/OL3W" },
      { externalId: "/works/OL4W" },
      { externalId: "works/OL4W" },
    ]);

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(200);

    expect(prismaFindMany).toHaveBeenCalledWith({
      where: { userId: "reader" },
      select: { externalId: true },
    });
    expect(response.body).toEqual([
      {
        externalId: "openlibrary:/works/OL3W",
        title: "Дюна",
        authors: ["Фрэнк Герберт"],
        isAdded: true,
      },
      {
        externalId: "openlibrary:/works/OL4W",
        title: "Другая книга",
        authors: [],
        isAdded: false,
      },
    ]);
  });

  it("marks the same result only for the reader who saved it", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .twice()
      .reply(
        200,
        googleSuccess([{ id: "solaris", volumeInfo: { title: "Солярис" } }]),
      );
    prismaFindMany.mockImplementation(
      ({ where }: { where: { userId: string } }) =>
        Promise.resolve(
          where.userId === "owner" ? [{ externalId: "solaris" }] : [],
        ),
    );

    const saved = await request(app.getHttpServer())
      .get("/books/search")
      .set("x-test-reader", "owner")
      .query({ q: "Солярис" })
      .expect(200);
    const unsaved = await request(app.getHttpServer())
      .get("/books/search")
      .set("x-test-reader", "visitor")
      .query({ q: "Солярис" })
      .expect(200);

    expect(saved.body).toEqual([
      { externalId: "solaris", title: "Солярис", authors: [], isAdded: true },
    ]);
    expect(unsaved.body).toEqual([
      { externalId: "solaris", title: "Солярис", authors: [], isAdded: false },
    ]);
  });

  it("returns 502 with a generic message when both catalogs fail", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    const googleScope = nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(429, {
        error: {
          message: `${GOOGLE_RESPONSE_BODY} ${SECRET_KEY}`,
        },
      });
    const openLibraryScope = nock(OPEN_LIBRARY_URL)
      .get("/search.json")
      .matchHeader("user-agent", /^BookTracker\//)
      .query(true)
      .reply(503, {
        error: { message: `${OPEN_LIBRARY_RESPONSE_BODY} ${SECRET_KEY}` },
      });

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(502);

    expect(googleScope.isDone()).toBe(true);
    expect(openLibraryScope.isDone()).toBe(true);
    expect(prismaFindMany).not.toHaveBeenCalled();
    expect(response.headers["content-type"]).toMatch(
      /application\/problem\+json/,
    );
    const { requestId, ...problem } = response.body as Record<string, unknown>;
    expect(requestId).toEqual(expect.any(String));
    expect(problem).toEqual({
      type: "/problems/catalog-unavailable",
      title: "Book catalog is temporarily unavailable",
      status: 502,
      code: "CATALOG_UNAVAILABLE",
    });

    const serializedLogs = logs.messages().join("\n");
    expect(serializedLogs).not.toContain(SECRET_KEY);
    expect(serializedLogs).not.toContain(GOOGLE_RESPONSE_BODY);
    expect(serializedLogs).not.toContain(OPEN_LIBRARY_RESPONSE_BODY);
    expect(serializedLogs).not.toContain(GOOGLE_BOOKS_URL);
    expect(serializedLogs).not.toContain(OPEN_LIBRARY_URL);
    expect(JSON.stringify(response.body)).not.toContain(SECRET_KEY);
    expect(JSON.stringify(response.body)).not.toContain(GOOGLE_RESPONSE_BODY);
    expect(JSON.stringify(response.body)).not.toContain(
      OPEN_LIBRARY_RESPONSE_BODY,
    );

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(2);
    expectAttempt(attempts[0], {
      catalog: "google_books",
      outcome: "failure",
      failureType: "http",
      httpStatus: 429,
      resultCount: 0,
    });
    expectAttempt(attempts[1], {
      catalog: "open_library",
      outcome: "failure",
      failureType: "http",
      httpStatus: 503,
      resultCount: 0,
    });
  });

  it("returns 502 when Open Library times out after Google fails", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(429, { error: { message: GOOGLE_RESPONSE_BODY } });
    nock(OPEN_LIBRARY_URL)
      .get("/search.json")
      .matchHeader("user-agent", /^BookTracker\//)
      .query(true)
      .delay(1_000)
      .reply(200, { numFound: 0, docs: [] });

    const startedAt = Date.now();
    await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Дюна" })
      .expect(502);
    const elapsed = Date.now() - startedAt;

    expect(elapsed).toBeLessThan(800);

    const attempts = parseAttemptLogs(logs.messages());
    expect(attempts).toHaveLength(2);
    expectAttempt(attempts[0], {
      catalog: "google_books",
      outcome: "failure",
      failureType: "http",
      httpStatus: 429,
      resultCount: 0,
    });
    expectAttempt(attempts[1], {
      catalog: "open_library",
      outcome: "failure",
      failureType: "timeout",
      resultCount: 0,
    });
  });

  it("returns 500 for a database error without trying the fallback", async () => {
    process.env.GOOGLE_API_KEY = SECRET_KEY;
    nock(GOOGLE_BOOKS_URL)
      .get("/books/v1/volumes")
      .query(true)
      .reply(
        200,
        googleSuccess([
          {
            id: "solaris",
            volumeInfo: { title: "Солярис", authors: ["Станислав Лем"] },
          },
        ]),
      );
    const openLibraryScope = openLibrarySuccess("Солярис", [DUNE_DOC]);
    prismaFindMany.mockRejectedValue(
      new Error(`database unavailable at ${SECRET_KEY}`),
    );

    const response = await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Солярис" })
      .expect(500)
      .expect("Content-Type", /application\/problem\+json/);

    const { requestId, ...problem } = response.body as Record<string, unknown>;
    expect(requestId).toEqual(expect.any(String));
    expect(problem).toEqual({
      type: "about:blank",
      title: "Internal Server Error",
      status: 500,
      code: "INTERNAL_ERROR",
    });
    expect(openLibraryScope.isDone()).toBe(false);
    expect(JSON.stringify(response.body)).not.toContain(SECRET_KEY);
    expect(JSON.stringify(response.body)).not.toMatch(/database unavailable/i);

    const messages = logs.messages();
    expect(messages.join("\n")).toMatch(/database/i);
    expect(messages.join("\n")).not.toContain(SECRET_KEY);

    const attempts = parseAttemptLogs(messages);
    expect(attempts).toHaveLength(1);
    expectAttempt(attempts[0], {
      catalog: "google_books",
      outcome: "success",
      httpStatus: 200,
      resultCount: 1,
    });
  });
});
