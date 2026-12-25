import { expect, test } from "@playwright/test";

import { signInAsNewReader } from "./auth-fixtures";

test("a saved book keeps its status and rating after reload", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);

  await page.getByPlaceholder("Введите название книги...").fill("Солярис");
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Солярис", exact: true }),
  ).toBeVisible();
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
  await expect(
    page.getByRole("heading", { name: "Солярис", exact: true }),
  ).toBeVisible();
  await expect(status).toHaveText("Прочитано");
  await expect(fourthStar).toHaveAttribute("aria-pressed", "true");
  await expect(fifthStar.locator("svg")).toHaveCSS("fill", "none");
});

test("search reflects a book added to and removed from the library", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);
  const findSolaris = async () => {
    await page.getByPlaceholder("Введите название книги...").fill("Солярис");
    await page.getByRole("button", { name: "Найти", exact: true }).click();
  };
  const add = page.getByRole("button", { name: "В библиотеку", exact: true });
  const added = page.getByRole("button", { name: "В библиотеке", exact: true });
  const library = page.getByRole("link", { name: "Библиотека", exact: true });
  const search = page.getByRole("link", { name: "Поиск", exact: true });

  await findSolaris();
  await add.click();
  await expect(added).toBeDisabled();
  await library.click();
  await expect(page.getByTestId("library-book-card")).toHaveCount(1);
  await search.click();
  await findSolaris();
  await expect(added).toBeDisabled();

  await library.click();
  await page.getByRole("button", { name: "Удалить «Солярис»" }).click();
  await expect(page.getByTestId("library-book-card")).toHaveCount(0);
  await search.click();
  await findSolaris();
  await expect(add).toBeEnabled();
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

for (const width of [320, 472, 1280]) {
  test(`private screens keep their layout when switching language at ${width}px`, async ({
    page,
    request,
  }) => {
    await signInAsNewReader(page, request);
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);

    const main = page.getByRole("main");
    const header = page.getByRole("banner");
    const card = main.locator('[data-slot="card"]');
    const boxes = () =>
      page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            'header a, header button, main h1, main p, main input, main button, main a, main [data-slot="card"]',
          ),
        ).map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return [x, y, width, height];
        }),
      );

    const compareLanguages = async (
      ruHeading: string,
      enHeading: string,
      hasBook = false,
    ) => {
      await expect(
        main.getByRole("heading", { name: ruHeading }),
      ).toBeVisible();
      if (hasBook) await expect(card).toBeVisible();
      const initial = await boxes();
      for (const [language, heading] of [
        ["EN", enHeading],
        ["RU", ruHeading],
      ]) {
        await header.getByRole("link", { name: language, exact: true }).click();
        await expect(
          main.getByRole("heading", { name: heading }),
        ).toBeVisible();
        if (hasBook) await expect(card).toBeVisible();
        expect(await boxes()).toEqual(initial);
      }
    };

    await compareLanguages("Поиск книг", "Find books");
    await header.getByRole("link", { name: "Библиотека", exact: true }).click();
    await expect(
      main.getByText("Библиотека пока пустая", { exact: true }),
    ).toBeVisible();
    await compareLanguages("Моя библиотека", "My library");

    await header.getByRole("link", { name: "Поиск", exact: true }).click();
    await main.getByRole("textbox").fill("Солярис");
    await main.getByRole("button", { name: "Найти", exact: true }).click();
    await compareLanguages("Поиск книг", "Find books", true);
    await main
      .getByRole("button", { name: "В библиотеку", exact: true })
      .click();
    await expect(
      main.getByRole("button", { name: "В библиотеке", exact: true }),
    ).toBeDisabled();
    await header.getByRole("link", { name: "Библиотека", exact: true }).click();
    await compareLanguages("Моя библиотека", "My library", true);
  });
}

test("interactive controls show a pointer cursor", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);

  await expect(page.getByRole("button", { name: "Выйти" })).toHaveCSS(
    "cursor",
    "pointer",
  );
  await expect(
    page.getByRole("button", { name: "Переключить тему" }),
  ).toHaveCSS("cursor", "pointer");
  await expect(
    page.getByRole("button", { name: "Найти", exact: true }),
  ).toHaveCSS("cursor", "pointer");
  await expect(page.getByRole("link", { name: "EN", exact: true })).toHaveCSS(
    "cursor",
    "pointer",
  );

  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toHaveCSS(
    "cursor",
    "pointer",
  );
  await expect(
    page.getByRole("button", { name: "Search", exact: true }),
  ).toHaveCSS("cursor", "pointer");
});

test("navigation labels stay centered in their tabs", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);

  const centerOffset = (name: string) =>
    page.getByRole("link", { name, exact: true }).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element.querySelector("span > span")!);
      const text = range.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      return Math.abs(text.x + text.width / 2 - (box.x + box.width / 2));
    });

  expect(await centerOffset("Библиотека")).toBeLessThan(1);

  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Find books" })).toBeVisible();
  expect(await centerOffset("Search")).toBeLessThan(1);
  expect(await centerOffset("Library")).toBeLessThan(1);
});
