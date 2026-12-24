import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("a saved Open Library fallback book survives reload", async ({
  page,
  request,
}) => {
  const email = `fallback-${randomUUID()}@example.com`;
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

  await page.getByPlaceholder("Введите название книги...").fill("Дюна");
  await page.getByRole("button", { name: "Найти", exact: true }).click();

  await expect(page.getByText("Дюна", { exact: true })).toBeVisible();
  await expect(page.getByText("Автор: Фрэнк Герберт")).toBeVisible();
  await page.getByRole("button", { name: "В библиотеку", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "В библиотеке", exact: true }),
  ).toBeDisabled();

  await page.getByRole("link", { name: "Библиотека" }).click();
  await expect(page).toHaveURL(/\/library$/);
  await expect(page.getByText("Дюна", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL(/\/library$/);
  await expect(page.getByText("Дюна", { exact: true })).toBeVisible();
});
