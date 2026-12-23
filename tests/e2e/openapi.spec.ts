import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import contract from "../../apps/api/openapi.json";

test("the published contract describes auth, search and library responses", async ({
  request,
}) => {
  const { apiUrl } = test.info().config.metadata;
  const credentials = {
    email: `contract-${randomUUID()}@example.com`,
    password: randomUUID(),
  };

  const published = await request.get(`${apiUrl}/api-json`);
  expect(published.status()).toBe(200);
  expect(await published.json()).toEqual(contract);

  const registration = await request.post(`${apiUrl}/auth/register`, {
    data: credentials,
  });
  expect(registration.status()).toBe(201);
  const user = await registration.json();
  expect(user).toEqual({
    id: expect.any(String),
    email: credentials.email,
    createdAt: expect.any(String),
  });

  const invalidLogin = await request.post(`${apiUrl}/auth/login`, {
    data: { ...credentials, password: randomUUID() },
  });
  expect(invalidLogin.status()).toBe(401);
  expect(await invalidLogin.json()).toMatchObject({
    status: 401,
    code: "INVALID_CREDENTIALS",
    requestId: expect.any(String),
  });

  const login = await request.post(`${apiUrl}/auth/login`, {
    data: credentials,
  });
  expect(login.status()).toBe(201);
  const session = await login.json();
  expect(Object.keys(session).sort()).toEqual([
    "accessToken",
    "refreshToken",
    "user",
  ]);
  expect(session.user).toEqual(user);
  expect(typeof session.accessToken).toBe("string");
  expect(typeof session.refreshToken).toBe("string");

  const refresh = await request.post(`${apiUrl}/auth/refresh`, {
    data: { refreshToken: session.refreshToken },
  });
  expect(refresh.status()).toBe(201);
  const refreshed = await refresh.json();
  expect(Object.keys(refreshed)).toEqual(["accessToken"]);
  expect(typeof refreshed.accessToken).toBe("string");

  const headers = { Authorization: `Bearer ${refreshed.accessToken}` };
  const search = await request.get(`${apiUrl}/books/search`, {
    headers,
    params: { q: "Солярис" },
  });
  expect(search.status()).toBe(200);

  const book = {
    externalId: "solaris-test-volume",
    title: "Солярис",
    authors: ["Станислав Лем"],
  };
  expect(await search.json()).toEqual([{ ...book, isAdded: false }]);

  const add = await request.post(`${apiUrl}/user-books`, {
    headers,
    data: { ...book, status: "planned" },
  });
  expect(add.status()).toBe(201);
  const saved = await add.json();
  expect(saved).toEqual({
    ...book,
    id: expect.any(String),
    userId: user.id,
    status: "planned",
    description: null,
    cover: null,
    rating: null,
    createdAt: expect.any(String),
  });

  const duplicate = await request.post(`${apiUrl}/user-books`, {
    headers,
    data: { ...book, status: "planned" },
  });
  expect(duplicate.status()).toBe(409);
  expect(duplicate.headers()["content-type"]).toContain(
    "application/problem+json",
  );
  expect(await duplicate.json()).toMatchObject({
    type: "/problems/book-already-added",
    status: 409,
    code: "BOOK_ALREADY_ADDED",
    requestId: expect.any(String),
  });

  const bookUrl = `${apiUrl}/user-books/${saved.id}`;
  const update = await request.patch(bookUrl, {
    headers,
    data: { status: "completed", rating: 5 },
  });
  expect(update.status()).toBe(200);
  const completed = { ...saved, status: "completed", rating: 5 };
  expect(await update.json()).toEqual(completed);

  const library = await request.get(`${apiUrl}/user-books`, { headers });
  expect(library.status()).toBe(200);
  expect(await library.json()).toEqual([completed]);

  const remove = await request.delete(bookUrl, { headers });
  expect(remove.status()).toBe(200);
  expect(await remove.json()).toEqual({ count: 1 });
});
