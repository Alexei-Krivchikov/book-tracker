import { randomUUID } from "node:crypto";
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

const SPECIAL_QUERY = "Дюна & Лем: 100%?";

async function signInAsNewReader(
  page: Page,
  request: APIRequestContext,
): Promise<void> {
  const email = `search-${randomUUID()}@example.com`;
  const password = randomUUID();
  const { apiUrl } = test.info().config.metadata;
  const registration = await request.post(`${apiUrl}/auth/register`, {
    data: { email, password },
  });
  expect(registration.status(), "test reader registration").toBe(201);

  await page.goto("/ru/login");
  await page.getByLabel("Электронная почта").fill(email);
  await page.getByLabel("Пароль").fill(password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(
    page.getByPlaceholder("Введите название книги..."),
  ).toBeVisible();
}

function trackSearchRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/books/search") {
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

  await page.getByPlaceholder("Введите название книги...").fill("Пустая выдача");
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
  await expect(
    page.getByText("Книги не найдены", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("Поиск временно недоступен")).toHaveCount(0);

  await expect(
    page.getByText("Медленная Дюна", { exact: true }),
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
    page.getByText("Поиск временно недоступен", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Повторить", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Книги не найдены", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("Повторная книга")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Найти", exact: true }),
  ).toBeEnabled();
  expect(searchRequests).toHaveLength(1);

  await page.getByRole("button", { name: "Повторить", exact: true }).click();

  await expect(
    page.getByRole("button", { name: "Поиск...", exact: true }),
  ).toBeDisabled();
  await expect(page.getByText("Поиск временно недоступен")).toHaveCount(0);

  await expect(page.getByText("Повторная книга", { exact: true })).toBeVisible();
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
    page.getByText("Поиск временно недоступен", { exact: true }),
  ).toBeVisible();

  await input.fill("Новая книга после ошибки");
  await page.getByRole("button", { name: "Найти", exact: true }).click();

  await expect(
    page.getByText("Новая книга после ошибки", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Поиск временно недоступен")).toHaveCount(0);
  await expect(
    page.getByText("Книги не найдены", { exact: true }),
  ).toHaveCount(0);
  expect(searchRequests).toHaveLength(2);
});

test("URL-encodes spaces, Cyrillic and special characters in the query", async ({
  page,
  request,
}) => {
  const searchRequests = trackSearchRequests(page);
  await signInAsNewReader(page, request);

  await page
    .getByPlaceholder("Введите название книги...")
    .fill(SPECIAL_QUERY);
  await page.getByRole("button", { name: "Найти", exact: true }).click();

  await expect(
    page.getByText("Найдено со спецсимволами", { exact: true }),
  ).toBeVisible();
  expect(searchRequests).toHaveLength(1);
  expect(new URL(searchRequests[0]).searchParams.get("q")).toBe(SPECIAL_QUERY);
  expect(searchRequests[0]).toContain(`q=${encodeURIComponent(SPECIAL_QUERY)}`);
});
