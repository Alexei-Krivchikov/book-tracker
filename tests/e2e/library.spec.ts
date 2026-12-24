import { expect, test } from "@playwright/test";

import { signInAsNewReader } from "./auth-fixtures";

test("a saved book keeps its status and rating after reload", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);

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
