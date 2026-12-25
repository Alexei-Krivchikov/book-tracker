import { expect, test, type Page } from "@playwright/test";

import { signInAsNewReader } from "./auth-fixtures";

const SPECIAL_QUERY = "Дюна & Лем: 100%?";

test("switches search language without losing the pending query", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);
  const searchRequests = trackSearchRequests(page);
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/books\/search\?/, async (route) => {
    await pending;
    await route.continue();
  });

  try {
    await page.getByPlaceholder("Введите название книги...").fill("Солярис");
    await page.getByRole("button", { name: "Найти", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Поиск...", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("link", { name: "EN", exact: true })
      .click({ timeout: 5000 });
    await expect(page).toHaveURL(/\/en\/books$/);
    await expect(page.getByRole("textbox", { name: "Book title" })).toHaveValue(
      "Солярис",
    );
    await expect(
      page.getByRole("button", { name: "Searching...", exact: true }),
    ).toBeDisabled();
  } finally {
    release();
  }

  await expect(
    page.getByRole("button", { name: "Add to library", exact: true }),
  ).toBeVisible();
  expect(searchRequests).toHaveLength(1);
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Book title" })).toHaveValue(
    "",
  );
  await page.getByRole("textbox", { name: "Book title" }).fill("Солярис");
  await page.getByRole("link", { name: "Library", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/library$/);
  await page.getByRole("link", { name: "Search", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Book title" })).toHaveValue(
    "",
  );
});

function trackSearchRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/bff/books/search") {
      requests.push(request.url());
    }
  });
  return requests;
}

test("shows no books found for a successful empty Google Books result", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);

  await page
    .getByPlaceholder("Введите название книги...")
    .fill("Пустая выдача");
  await page.getByRole("button", { name: "Найти", exact: true }).click();

  await expect(
    page.getByText("Книги не найдены", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Поиск временно недоступен")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Найти", exact: true }),
  ).toBeEnabled();
});

test("stays loading while waiting for the slow Open Library fallback", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);

  await page
    .getByPlaceholder("Введите название книги...")
    .fill("Медленная Дюна");
  await page.getByRole("button", { name: "Найти", exact: true }).click();

  await expect(
    page.getByRole("button", { name: "Поиск...", exact: true }),
  ).toBeDisabled();
  await expect(page.getByText("Книги не найдены", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.getByText("Поиск временно недоступен")).toHaveCount(0);

  await expect(
    page.getByRole("heading", { name: "Медленная Дюна", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Найти", exact: true }),
  ).toBeEnabled();
});

test("fails visibly when both catalogs fail and succeeds on retry", async ({
  page,
  request,
}) => {
  const searchRequests = trackSearchRequests(page);
  await signInAsNewReader(page, request);

  await page
    .getByPlaceholder("Введите название книги...")
    .fill("Повторный поиск");
  await page.getByRole("button", { name: "Найти", exact: true }).click();

  await expect(
    page.getByRole("main").getByRole("alert"),
  ).toHaveText(/Поиск временно недоступен \(Идентификатор запроса: [\da-f-]+\)/);
  await expect(
    page.getByRole("button", { name: "Повторить", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Книги не найдены", { exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("heading", { name: "Повторная книга", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Найти", exact: true }),
  ).toBeEnabled();
  expect(searchRequests).toHaveLength(1);

  await page.getByRole("button", { name: "Повторить", exact: true }).click();

  await expect(
    page.getByRole("button", { name: "Поиск...", exact: true }),
  ).toBeDisabled();
  await expect(page.getByText("Поиск временно недоступен")).toHaveCount(0);

  await expect(
    page.getByRole("heading", { name: "Повторная книга", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Поиск временно недоступен")).toHaveCount(0);
  expect(searchRequests).toHaveLength(2);
});

test("allows entering a new query after a failed search", async ({
  page,
  request,
}) => {
  const searchRequests = trackSearchRequests(page);
  await signInAsNewReader(page, request);

  const input = page.getByPlaceholder("Введите название книги...");
  await input.fill("Ошибка перед новым запросом");
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(
    page.getByRole("main").getByRole("alert"),
  ).toHaveText(/Поиск временно недоступен \(Идентификатор запроса: [\da-f-]+\)/);

  await input.fill("Новая книга после ошибки");
  await page.getByRole("button", { name: "Найти", exact: true }).click();

  await expect(
    page.getByRole("heading", {
      name: "Новая книга после ошибки",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByText("Поиск временно недоступен")).toHaveCount(0);
  await expect(page.getByText("Книги не найдены", { exact: true })).toHaveCount(
    0,
  );
  expect(searchRequests).toHaveLength(2);
});

test("URL-encodes spaces, Cyrillic and special characters in the query", async ({
  page,
  request,
}) => {
  const searchRequests = trackSearchRequests(page);
  await signInAsNewReader(page, request);

  await page.getByPlaceholder("Введите название книги...").fill(SPECIAL_QUERY);
  await page.getByRole("button", { name: "Найти", exact: true }).click();

  await expect(
    page.getByRole("heading", {
      name: "Найдено со спецсимволами",
      exact: true,
    }),
  ).toBeVisible();
  expect(searchRequests).toHaveLength(1);
  expect(new URL(searchRequests[0]).searchParams.get("q")).toBe(SPECIAL_QUERY);
  expect(searchRequests[0]).toContain(`q=${encodeURIComponent(SPECIAL_QUERY)}`);
});
