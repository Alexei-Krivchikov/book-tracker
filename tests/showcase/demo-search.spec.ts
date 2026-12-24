import { expect, test as base } from "@playwright/test";

const test = base.extend({
  context: async ({ context }, use, testInfo) => {
    const { apiUrl } = testInfo.config.metadata;
    const apiRequests: string[] = [];
    await context.route(`${apiUrl}/**`, (route) => {
      apiRequests.push(new URL(route.request().url()).pathname);
      return route.abort();
    });
    await use(context);
    expect(apiRequests, "Public demo should not call the API").toEqual([]);
  },
});

test.use({ locale: "en-US" });

async function openSearch(
  page: import("@playwright/test").Page,
  locale: "ru" | "en",
) {
  const searchLabel = locale === "ru" ? "Поиск" : "Search";
  await page
    .getByRole("navigation", {
      name: locale === "ru" ? "Разделы демо" : "Demo sections",
    })
    .getByRole("button", { name: searchLabel, exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: locale === "ru" ? "Поиск книг" : "Search books",
      exact: true,
    }),
  ).toBeVisible();
}

test("the Russian visitor finds Dune Messiah and adds it to the first shelf position", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await openSearch(page, "ru");

  const input = page.getByRole("searchbox", {
    name: "Название книги или автор",
  });
  await expect(input).toHaveValue("Дюна");
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(
    page.getByRole("heading", { name: "Дюна", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Дюна: Мессия", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("search-status")).toHaveText("Найдено книг: 2");

  await page
    .getByRole("button", { name: "Добавить на полку", exact: true })
    .click();

  await expect(page).toHaveURL(/\/ru\/demo$/);
  await expect(
    page.getByRole("heading", { name: "Моя полка", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Все", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const cards = page.getByTestId("shelf-grid").getByRole("article");
  await expect(cards).toHaveCount(7);
  await expect(cards.first()).toHaveAttribute("data-book-id", "messiah");
  await expect(cards.first()).toHaveAttribute("data-just-added", "true");
  await expect(
    cards.first().getByRole("heading", { name: "Дюна: Мессия" }),
  ).toBeVisible();
  const coverTexts = await cards
    .first()
    .getByTestId("book-cover")
    .locator("text")
    .allTextContents();
  expect(coverTexts.slice(0, 2)).toEqual(["Дюна:", "Мессия"]);
  await expect(page.getByRole("status")).toHaveText("7 из 19 книг");
  await expect(page.locator('[data-metric="onShelf"]')).toHaveText("19");
  expect(
    await cards
      .first()
      .evaluate((card) => getComputedStyle(card).animationName),
  ).toContain("book-enter");

  await page.getByRole("button", { name: "В планах", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("3 из 5 книг");
});

test("search transitions debounce, show loading, cancel stale results and clear", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2024-12-10T08:00:00") });
  await page.goto("/ru/demo");
  await openSearch(page, "ru");
  await page.clock.pauseAt(new Date("2024-12-10T08:00:10"));

  const input = page.getByRole("searchbox", {
    name: "Название книги или автор",
  });
  const status = page.getByTestId("search-status");
  const results = page.getByTestId("search-results");
  const cards = results.getByRole("article");

  await input.fill("Мастер");
  await expect(cards).toHaveCount(2);
  await expect(status).toHaveText("");
  await expect(results).not.toHaveAttribute("data-loading", "true");

  await page.clock.runFor(399);
  await expect(status).toHaveText("");
  await page.clock.runFor(1);
  await expect(status).toHaveText("Ищем книги…");
  await expect(page.getByTestId("search-spinner")).toBeVisible();
  await expect(results).toHaveAttribute("data-loading", "true");
  await expect(cards).toHaveCount(2);
  await expect
    .poll(() =>
      results.evaluate((element) => Number(getComputedStyle(element).opacity)),
    )
    .toBeLessThan(1);
  await expect(status).toHaveText("Ищем книги…");
  await page.clock.runFor(299);
  await expect(status).toHaveText("Ищем книги…");
  await page.clock.runFor(1);
  await expect(cards).toHaveCount(1);
  await expect(
    cards.first().getByRole("heading", { name: "Мастер и Маргарита" }),
  ).toBeVisible();
  await expect(status).toHaveText("Найдено книг: 1");
  await expect(results).not.toHaveAttribute("data-loading", "true");

  await input.fill("Пикник на обочине");
  await page.clock.runFor(100);
  await input.press("Enter");
  await expect(status).toHaveText("Ищем книги…");
  await page.clock.runFor(299);
  await expect(cards).toHaveCount(1);
  await page.clock.runFor(1);
  await expect(
    cards.first().getByRole("heading", { name: "Пикник на обочине" }),
  ).toBeVisible();

  await input.fill("Сто лет одиночества");
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(status).toHaveText("Ищем книги…");
  await page.clock.runFor(300);
  await expect(
    cards.first().getByRole("heading", { name: "Сто лет одиночества" }),
  ).toBeVisible();

  await input.fill("Дюна");
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(status).toHaveText("Ищем книги…");
  await page.clock.runFor(100);
  await input.fill("Мастер");
  await expect(status).toHaveText("");
  await expect(results).not.toHaveAttribute("data-loading", "true");
  await page.clock.runFor(300);
  await expect(cards).toHaveCount(1);
  await expect(
    cards.first().getByRole("heading", { name: "Сто лет одиночества" }),
  ).toBeVisible();
  await page.clock.runFor(100);
  await expect(status).toHaveText("Ищем книги…");
  await page.clock.runFor(300);
  await expect(cards).toHaveCount(1);
  await expect(
    cards.first().getByRole("heading", { name: "Мастер и Маргарита" }),
  ).toBeVisible();

  await input.fill("");
  await expect(cards).toHaveCount(0);
  await expect(status).toHaveText("");
  await expect(page.getByRole("button", { name: "Очистить" })).toBeDisabled();

  await input.fill("Дюна");
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(status).toHaveText("Ищем книги…");
  await page.getByRole("button", { name: "Очистить" }).click();
  await expect(input).toHaveValue("");
  await expect(cards).toHaveCount(0);
  await expect(status).toHaveText("");
  await expect(page.getByTestId("search-spinner")).toHaveCount(0);
  await page.clock.runFor(1000);
  await expect(cards).toHaveCount(0);
  await expect(status).toHaveText("");
});

test("search results stack in one column at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ru/demo");
  await openSearch(page, "ru");

  const cards = page.getByTestId("search-results").getByRole("article");
  await expect(cards).toHaveCount(2);
  const boxes = await cards.evaluateAll((items) =>
    items.map((item) => {
      const { x, y, width, height } = item.getBoundingClientRect();
      return { x, y, width, height };
    }),
  );
  expect(boxes[0].x).toBeCloseTo(boxes[1].x, 0);
  expect(boxes[0].width).toBeCloseTo(boxes[1].width, 0);
  expect(boxes[1].y).toBeGreaterThanOrEqual(boxes[0].y + boxes[0].height);
  expect(
    await page.locator("html").evaluate((root) => root.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("language and theme switches keep the search screen, query and result state", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await openSearch(page, "ru");
  const input = page.getByRole("searchbox", {
    name: "Название книги или автор",
  });
  await input.fill("Мастер");
  await input.press("Enter");
  await page.getByRole("link", { name: "EN", exact: true }).click();

  await expect(page).toHaveURL(/\/en\/demo$/);
  await expect(
    page.getByRole("heading", { name: "Search books", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("searchbox", { name: "Book title or author" }),
  ).toHaveValue("Мастер");
  await expect(
    page.getByRole("heading", {
      name: "The Master and Margarita",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("search-status")).toHaveText("Books found: 1");

  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("searchbox", { name: "Book title or author" }),
  ).toHaveValue("Мастер");
  await expect(
    page.getByRole("heading", { name: "Search books", exact: true }),
  ).toBeVisible();
});

test("English dark theme repeats the add journey and F5 resets demo while keeping the theme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/en/demo");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(28, 27, 25)",
  );
  await openSearch(page, "en");

  const input = page.getByRole("searchbox", { name: "Book title or author" });
  await expect(input).toHaveValue("Dune");
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(
    page.getByRole("heading", { name: "Dune Messiah", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("search-status")).toHaveText("Books found: 2");

  await page.getByRole("button", { name: "Add to shelf", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "My shelf", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "All", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const cards = page.getByTestId("shelf-grid").getByRole("article");
  await expect(cards).toHaveCount(7);
  await expect(cards.first()).toHaveAttribute("data-book-id", "messiah");
  const coverTexts = await cards
    .first()
    .getByTestId("book-cover")
    .locator("text")
    .allTextContents();
  expect(coverTexts.slice(0, 2)).toEqual(["Dune", "Messiah"]);
  await expect(page.getByRole("status")).toHaveText("7 of 19 books");
  await expect(page.locator('[data-metric="onShelf"]')).toHaveText("19");
  await expect(cards.first().getByTestId("book-cover")).toHaveCSS(
    "background-color",
    "rgb(59, 47, 75)",
  );

  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(246, 241, 231)",
  );
  await expect(
    page.getByRole("button", { name: "All", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("shelf-grid").getByRole("article")).toHaveCount(
    6,
  );
  await expect(page.getByRole("status")).toHaveText("6 of 18 books");
});

test("adding a book and changing counters respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru/demo");
  await openSearch(page, "ru");
  await page
    .getByRole("button", { name: "Добавить на полку", exact: true })
    .click();

  const card = page.locator('[data-book-id="messiah"][data-just-added="true"]');
  await expect(card).toBeVisible();
  expect(
    await card.evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
  const metric = page.locator('[data-metric="onShelf"][data-updated="true"]');
  await expect(metric).toHaveText("19");
  expect(
    await metric.evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
});
