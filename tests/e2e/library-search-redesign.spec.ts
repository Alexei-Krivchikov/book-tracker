import { expect, test, type Page } from "@playwright/test";

import { signInAsNewReader } from "./auth-fixtures";

async function addBook(page: Page, query: string) {
  await page.getByPlaceholder("Введите название книги...").fill(query);
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(page.getByTestId("search-result-card").first()).toBeVisible();
  await page.getByRole("button", { name: "В библиотеку", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "В библиотеке", exact: true }),
  ).toBeDisabled();
}

test("library shows a demo-style cover grid, filters and controls across locales, themes and widths", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);
  await addBook(page, "Солярис");
  await addBook(page, "Дюна");

  await page.getByRole("link", { name: "Библиотека" }).click();
  await expect(
    page.getByRole("heading", { name: "Моя библиотека" }),
  ).toBeVisible();
  await expect(page.getByTestId("library-book-card")).toHaveCount(2);
  await expect(page.getByTestId("book-cover-placeholder")).toHaveCount(2);
  await expect(
    page.getByTestId("book-cover-placeholder").first(),
  ).toContainText("Нет обложки");

  const filters = page.getByRole("group", { name: "Фильтр полки" });
  await expect(filters.getByRole("button")).toHaveCount(5);

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const columns = await page
      .getByTestId("library-grid")
      .evaluate(
        (element) =>
          getComputedStyle(element).gridTemplateColumns.split(" ").length,
      );
    if (width === 390) {
      expect(columns).toBe(1);
    } else {
      expect(columns).toBeGreaterThanOrEqual(2);
      expect(columns).toBeLessThanOrEqual(6);
    }
    expect(
      await page.locator("body").evaluate((body) => body.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }

  const firstCard = page.getByTestId("library-book-card").first();
  const status = firstCard.getByRole("combobox");
  const statusBox = await status.boundingBox();
  expect(statusBox!.height).toBeGreaterThanOrEqual(44);
  await status.click();
  await page.getByRole("option", { name: "Читаю" }).click();
  await expect(status).toHaveText("Читаю");

  await filters.getByRole("button", { name: "Читаю", exact: true }).click();
  await expect(page.getByTestId("library-book-card")).toHaveCount(1);

  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { name: "My library" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Reading", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("library-book-card")).toHaveCount(1);
  await expect(page.getByTestId("book-cover-placeholder")).toContainText(
    "No cover",
  );

  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("button", { name: "Reading", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("library-book-card")).toHaveCount(1);

  const star = page.getByRole("button", { name: "Rate 4 out of 5" });
  const starBox = await star.boundingBox();
  expect(starBox!.width).toBeGreaterThanOrEqual(44);
  expect(starBox!.height).toBeGreaterThanOrEqual(44);
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  const remove = page.getByRole("button", { name: /^Remove / });
  const removeBox = await remove.boundingBox();
  expect(removeBox!.width).toBeGreaterThanOrEqual(44);
  expect(removeBox!.height).toBeGreaterThanOrEqual(44);
});

test("search results use the shared demo-style card and cover across locales, themes and widths", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ru/books");
    await page.getByPlaceholder("Введите название книги...").fill("Солярис");
    await page.getByRole("button", { name: "Найти", exact: true }).click();

    const card = page.getByTestId("search-result-card");
    await expect(card).toHaveCount(1);
    await expect(card).toHaveAttribute("data-slot", "card");
    await expect(card.getByTestId("book-cover-placeholder")).toContainText(
      "Нет обложки",
    );
    await expect(card).toContainText("Автор: Станислав Лем");
    await expect(
      card.getByRole("button", { name: "В библиотеку", exact: true }),
    ).toHaveClass(/paper-button/);

    const columns = await page
      .getByTestId("search-results")
      .evaluate(
        (element) =>
          getComputedStyle(element).gridTemplateColumns.split(" ").length,
      );
    if (width === 390) {
      expect(columns).toBe(1);
    } else {
      expect(columns).toBeGreaterThanOrEqual(2);
      expect(columns).toBeLessThanOrEqual(6);
    }
    expect(
      await page.locator("body").evaluate((body) => body.scrollWidth),
    ).toBeLessThanOrEqual(width);

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
    await expect(card).toBeVisible();
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light");

    await page.getByRole("link", { name: "EN", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Find books" }),
    ).toBeVisible();
    await expect(card).toContainText("Author: Станислав Лем");
    const add = page.getByRole("button", {
      name: "Add to library",
      exact: true,
    });
    await expect(add).toBeVisible();

    if (width === 1280) {
      await add.click();
      await expect(
        page.getByRole("button", { name: "In library", exact: true }),
      ).toBeDisabled();
      await page.getByRole("link", { name: "Library", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "My library" }),
      ).toBeVisible();
      await expect(page.getByTestId("library-book-card")).toHaveCount(1);
    }
  }
});
