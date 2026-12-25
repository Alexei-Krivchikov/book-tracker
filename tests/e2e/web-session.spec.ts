import { expect, test, type Page } from "@playwright/test";
import { Pool } from "pg";
import { registerReader, signInAsNewReader } from "./auth-fixtures";

const sessionPath = "/api/bff/auth/web-session";
const libraryPath = "/api/bff/user-books";
const sessionCookie = "book-tracker-session";

async function signInEnglish(
  page: Page,
  { email, password }: { email: string; password: string },
) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

async function sessionHeader(page: Page) {
  const cookie = (await page.context().cookies()).find(
    ({ name }) => name === sessionCookie,
  );
  if (!cookie) throw new Error("Missing session cookie");
  return `${cookie.name}=${cookie.value}`;
}

test("logout revokes the same session on both web instances", async ({
  page,
  request,
}) => {
  const { secondWebUrl } = test.info().config.metadata;
  const reader = await signInAsNewReader(page, request);
  const firstUrl = new URL(page.url()).origin;
  const cookie = await sessionHeader(page);
  const otherSession = await request.post(`${firstUrl}${sessionPath}`, {
    headers: { origin: firstUrl },
    data: reader,
  });
  expect(otherSession.status()).toBe(201);

  for (const origin of [firstUrl, secondWebUrl]) {
    const response = await request.get(`${origin}/ru/library`, {
      headers: { cookie },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(200);
  }

  await page.goto(`${secondWebUrl}/ru/library`);
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await expect(page).toHaveURL(`${secondWebUrl}/ru/login`);

  for (const origin of [firstUrl, secondWebUrl]) {
    const response = await request.get(`${origin}/ru/library`, {
      headers: { cookie },
      maxRedirects: 0,
    });
    expect(response.status(), `revoked session at ${origin}`).toBe(307);
    expect(new URL(response.headers().location, origin).pathname).toBe(
      "/ru/login",
    );
    const shelf = await request.get(`${origin}${libraryPath}`, {
      headers: { cookie },
    });
    expect(shelf.status()).toBe(401);
  }

  const otherShelf = await request.get(`${secondWebUrl}${libraryPath}`);
  expect(otherShelf.status()).toBe(200);
  expect(await otherShelf.json()).toEqual([]);
});

test("the browser receives only reader details and writes require the web origin", async ({
  request,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin;
  const reader = await registerReader(request);
  const started = Date.now();
  const login = await request.post(sessionPath, {
    headers: { origin },
    data: reader,
  });
  expect(login.status()).toBe(201);
  expect(await login.json()).toEqual({
    id: expect.any(String),
    email: reader.email,
  });
  const cookie = login.headers()["set-cookie"];
  expect(cookie).toMatch(/Path=\/;.*HttpOnly;.*SameSite=lax/i);
  const expiry = /Expires=([^;]+)/i.exec(cookie)?.[1];
  if (!expiry) throw new Error("Missing session expiration");
  expect(
    Math.abs(new Date(expiry).getTime() - started - 7 * 86400_000),
  ).toBeLessThan(5000);

  const missingOrigin = await request.delete(sessionPath);
  expect(missingOrigin.status()).toBe(403);
  const wrongOrigin = await request.post(libraryPath, {
    headers: { origin: "https://other.example.test" },
    data: { title: "Cross-origin write", authors: [], status: "planned" },
  });
  expect(wrongOrigin.status()).toBe(403);
  const shelf = await request.get(libraryPath);
  expect(shelf.status()).toBe(200);
  expect(shelf.headers()["set-cookie"]).toBeUndefined();
  expect(await shelf.json()).toEqual([]);
});

test("an expired session returns to the localized library and unsafe returns go to search", async ({
  page,
  request,
}) => {
  const reader = await registerReader(request);
  await page.goto("/en/login?next=https%3A%2F%2Fexample.test%2Fen%2Flibrary");
  await signInEnglish(page, reader);
  await expect(page).toHaveURL("/en/books");

  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const expired = await db.query(
      'UPDATE "WebSession" SET "expiresAt" = CURRENT_TIMESTAMP - INTERVAL \'1 second\' WHERE "userId" = (SELECT id FROM "User" WHERE email = $1)',
      [reader.email],
    );
    expect(expired.rowCount).toBe(1);
  } finally {
    await db.end();
  }

  await page.goto("/en/library");
  await expect(page).toHaveURL("/en/login?next=%2Fen%2Flibrary");
  await page.getByRole("link", { name: "RU", exact: true }).click();
  await expect(page).toHaveURL("/ru/login?next=%2Fru%2Flibrary");
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL("/en/login?next=%2Fen%2Flibrary");
  await signInEnglish(page, reader);
  await expect(page).toHaveURL("/en/library");
});

test("logout preserves the cookie on failure and succeeds when the revocation response was lost", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);
  const origin = new URL(page.url()).origin;
  const cookie = await sessionHeader(page);
  let attempts = 0;
  await page.route(`**${sessionPath}`, async (route) => {
    if (route.request().method() !== "DELETE") return route.continue();
    attempts += 1;
    if (attempts === 1) {
      return route.fulfill({
        status: 502,
        contentType: "application/problem+json",
        json: {
          status: 502,
          code: "API_UNAVAILABLE",
          requestId: "logout-request",
        },
      });
    }
    if (attempts === 2) {
      const revoke = await request.delete(sessionPath, {
        headers: { origin, cookie },
      });
      expect(revoke.status()).toBe(204);
      return route.abort("connectionreset");
    }
    return route.continue();
  });

  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  const alert = page.getByRole("banner").getByRole("alert");
  await expect(alert).toContainText("logout-request");
  expect(await sessionHeader(page)).toBe(cookie);
  expect((await page.request.get(sessionPath)).status()).toBe(200);
  await page.getByRole("button", { name: "Повторить", exact: true }).click();
  await expect(alert).toContainText("Нет связи с сервером");
  expect(await sessionHeader(page)).toBe(cookie);
  await page.getByRole("button", { name: "Повторить", exact: true }).click();
  await expect(page).toHaveURL("/ru/login");
  expect(
    (await page.context().cookies()).some(({ name }) => name === sessionCookie),
  ).toBe(false);
  expect(attempts).toBe(3);
});

test("a late shelf response is cancelled on logout and stays out of the next reader's library", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);
  const origin = new URL(page.url()).origin;
  const add = await page.request.post(libraryPath, {
    headers: { origin },
    data: {
      externalId: "first-reader-book",
      title: "First reader's book",
      authors: ["Author"],
      status: "planned",
    },
  });
  expect(add.status()).toBe(201);
  const otherTab = await page.context().newPage();
  await otherTab.goto("/en/library");
  await expect(
    otherTab.getByRole("heading", { name: "First reader's book" }),
  ).toBeVisible();
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  const failed = page.waitForEvent("requestfailed", {
    predicate: (pending) => pending.url().endsWith(libraryPath),
  });
  let ready!: () => void;
  const captured = new Promise<void>((resolve) => {
    ready = resolve;
  });
  await page.route(
    `**${libraryPath}`,
    async (route) => {
      const response = await route.fetch();
      expect(await response.json()).toEqual([
        expect.objectContaining({ title: "First reader's book" }),
      ]);
      ready();
      await hold;
      await route.fulfill({ response }).catch(() => undefined);
    },
    { times: 1 },
  );

  try {
    await page.goto("/en/library");
    await captured;
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL("/en/login");
    await expect(otherTab).toHaveURL("/en/login?next=%2Fen%2Flibrary");
    await failed;
    const second = await registerReader(request);
    await signInEnglish(page, second);
    await expect(page).toHaveURL("/en/books");
    await page.getByRole("link", { name: "Library", exact: true }).click();
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
      "Your library is empty",
    );
    release();
    await expect(
      page.getByRole("heading", { name: "First reader's book" }),
    ).toHaveCount(0);
    const existing = await add.json();
    const patch = await page.request.patch(`${libraryPath}/${existing.id}`, {
      headers: { origin },
      data: { status: "completed" },
    });
    expect(patch.status()).toBe(404);
  } finally {
    release();
  }
});

test("a lost write response is never retried automatically", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);
  const origin = new URL(page.url()).origin;
  const cookie = await sessionHeader(page);
  let submissions = 0;
  await page.route(`**${libraryPath}`, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    submissions += 1;
    const saved = await request.post(libraryPath, {
      headers: { origin, cookie },
      data: route.request().postDataJSON(),
    });
    expect(saved.status()).toBe(201);
    await route.abort("connectionreset");
  });

  await page.getByRole("textbox", { name: "Название книги" }).fill("Солярис");
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await page.getByRole("button", { name: "В библиотеку", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Нет связи с сервером. Попробуйте ещё раз",
  );
  await page.getByRole("link", { name: "Библиотека", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Солярис", exact: true }),
  ).toBeVisible();
  expect(submissions).toBe(1);
  await page
    .getByRole("button", { name: "Удалить «Солярис»", exact: true })
    .click();
  await expect(page.getByRole("main").getByRole("status")).toHaveText(
    "Библиотека пока пустая",
  );
  await page.reload();
  await expect(page.getByRole("main").getByRole("status")).toHaveText(
    "Библиотека пока пустая",
  );
});

test("a legacy web cookie requires one sign-in and books saved through the JWT API remain", async ({
  page,
  request,
  baseURL,
}) => {
  const { apiUrl } = test.info().config.metadata;
  const credentials = await registerReader(request);
  const jwt = await request.post(`${apiUrl}/auth/login`, { data: credentials });
  expect(jwt.status()).toBe(201);
  const { accessToken } = await jwt.json();
  const saved = await request.post(`${apiUrl}/user-books`, {
    headers: { authorization: `Bearer ${accessToken}` },
    data: {
      externalId: "existing-book",
      title: "Existing book",
      authors: ["Author"],
      status: "planned",
    },
  });
  expect(saved.status()).toBe(201);

  await page.context().addCookies([
    {
      url: baseURL,
      name: "authjs.session-token",
      value: "legacy-session",
      httpOnly: true,
    },
  ]);
  await page.goto("/en/library");
  await expect(page).toHaveURL("/en/login?next=%2Fen%2Flibrary");
  await signInEnglish(page, credentials);
  await expect(page).toHaveURL("/en/library");
  await expect(
    page.getByRole("heading", { name: "Existing book" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Existing book" }),
  ).toBeVisible();
});
