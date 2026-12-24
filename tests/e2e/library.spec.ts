import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("a saved book keeps its status and rating after reload", async ({
  page,
  request,
}) => {
  const email = `reader-${randomUUID()}@example.com`;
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

  await page.getByPlaceholder("Введите название книги...").fill("Солярис");
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(page.getByText("Солярис", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "В библиотеку", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "В библиотеке", exact: true }),
  ).toBeDisabled();
  await page.getByRole("link", { name: "Библиотека" }).click();

  const status = page.getByRole("combobox");
  await expect(status).toHaveText("Запланировано");
  await status.click();
  await page.getByRole("option", { name: "Прочитано" }).click();
  await expect(status).toHaveText("Прочитано");

  const ratingButtons = page
    .getByText("Оценка", { exact: true })
    .locator("..")
    .getByRole("button");
  const fourthStar = ratingButtons.nth(3).locator("svg");
  const fifthStar = ratingButtons.nth(4).locator("svg");
  await expect(fourthStar).toHaveCSS("fill", "none");
  await ratingButtons.nth(3).click();
  await expect(fourthStar).not.toHaveCSS("fill", "none");

  await page.reload();
  await expect(page.getByText("Солярис", { exact: true })).toBeVisible();
  await expect(status).toHaveText("Прочитано");
  await expect(fourthStar).not.toHaveCSS("fill", "none");
  await expect(fifthStar).toHaveCSS("fill", "none");
});
