import { expect, test } from "@playwright/test";

import { signInAsNewReader } from "./auth-fixtures";

test("a saved Open Library fallback book survives reload", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);

  await page.getByPlaceholder("Введите название книги...").fill("Дюна");
  await page.getByRole("button", { name: "Найти", exact: true }).click();

  await expect(
    page.getByRole("heading", { name: "Дюна", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Автор: Фрэнк Герберт")).toBeVisible();
  await page.getByRole("button", { name: "В библиотеку", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "В библиотеке", exact: true }),
  ).toBeDisabled();

  await page.getByRole("link", { name: "Библиотека" }).click();
  await expect(page).toHaveURL(/\/library$/);
  await expect(
    page.getByRole("heading", { name: "Дюна", exact: true }),
  ).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL(/\/library$/);
  await expect(
    page.getByRole("heading", { name: "Дюна", exact: true }),
  ).toBeVisible();
});
