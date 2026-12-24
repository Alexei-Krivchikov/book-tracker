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

  const fourthStar = page.getByRole("button", { name: "Оценка 4 из 5" });
  const fifthStar = page.getByRole("button", { name: "Оценка 5 из 5" });
  await expect(fourthStar).toHaveAttribute("aria-pressed", "false");
  await fourthStar.click();
  await expect(fourthStar).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await expect(page.getByText("Солярис", { exact: true })).toBeVisible();
  await expect(status).toHaveText("Прочитано");
  await expect(fourthStar).toHaveAttribute("aria-pressed", "true");
  await expect(fifthStar.locator("svg")).toHaveCSS("fill", "none");
});

test("private screens use the localized header and theme on phone and desktop", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/ru/books");
      await expect(page.locator("html")).toHaveCSS("color-scheme", theme);
      await expect(
        page.getByRole("heading", { name: "Поиск книг" }),
      ).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/,
      );
      const brand = await page
        .getByText("Book Tracker", { exact: true })
        .boundingBox();
      const search = await page
        .getByRole("link", { name: "Поиск", exact: true })
        .boundingBox();
      expect(search!.height).toBeGreaterThanOrEqual(44);
      if (width === 390) {
        expect(search!.y).toBeGreaterThan(brand!.y + brand!.height);
      } else {
        expect(search!.y).toBeLessThan(brand!.y + brand!.height);
      }

      await page.getByRole("link", { name: "EN", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Find books" }),
      ).toBeVisible();
      await expect(page.locator("html")).toHaveCSS("color-scheme", theme);
      await page.getByRole("link", { name: "Library", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "My library" }),
      ).toBeVisible();
      await expect(page.getByText("Your library is empty")).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/,
      );
      await page.getByRole("link", { name: "RU", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Моя библиотека" }),
      ).toBeVisible();
      expect(
        await page.locator("body").evaluate((body) => body.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
  await page.getByRole("button", { name: "Переключить тему" }).click();
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { name: "My library" })).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
});
