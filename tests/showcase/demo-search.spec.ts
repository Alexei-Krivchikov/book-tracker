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
    expect(apiRequests, "Public pages should not call the API").toEqual([]);
  },
});

test.use({ locale: "en-US" });

async function openSearch(
  page: import("@playwright/test").Page,
  locale: "ru" | "en",
) {
  const label = locale === "ru" ? "Найти книгу" : "Find a book";
  await page
    .getByRole("banner")
    .getByRole("button", { name: label, exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: locale === "ru" ? "Найти книгу" : "Find a book",
      level: 1,
      exact: true,
    }),
  ).toBeVisible();
}

test("the Russian visitor finds Dune Messiah and adds it to the first shelf position", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await openSearch(page, "ru");

  const input = page.getByRole("searchbox", { name: "Название или автор" });
  await expect(input).toHaveValue("Дюна");
  await expect(
    page.getByTestId("search-results").getByRole("article"),
  ).toHaveCount(2);
  await expect(
    page.getByRole("heading", { name: "Дюна", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Дюна: Мессия", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("search-status")).toHaveText(
    "Поиск по семи образцовым книгам",
  );

  await page.getByRole("button", { name: "＋ На полку", exact: true }).click();
  const animations = await page.evaluate(() => document.getAnimations().length);
  expect(animations).toBeGreaterThan(0);

  await expect(page).toHaveURL(/\/ru\/demo$/);
  await expect(
    page.getByRole("heading", { name: "Моя полка", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Все", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const cards = page.getByTestId("shelf-grid").getByRole("article");
  await expect(cards).toHaveCount(7);
  await expect(cards.first()).toHaveAttribute("data-id", "messiah");
  await expect(
    cards.first().getByRole("heading", { name: "Дюна: Мессия" }),
  ).toBeVisible();
  const coverTexts = await cards
    .first()
    .getByTestId("book-cover")
    .locator("text")
    .allTextContents();
  expect(coverTexts.slice(0, 2)).toEqual(["Дюна:", "Мессия"]);
  await expect(page.getByTestId("demo-footer")).toHaveText(
    "Показано 7 из 19 · Все",
  );
  await expect(page.getByTestId("demo-notice")).toHaveText(
    "✓ «Дюна: Мессия» добавлена в планы",
  );
  await expect(page.locator('[data-metric="onShelf"]')).toHaveText("19");

  await page.getByRole("button", { name: "В планах", exact: true }).click();
  await expect(page.getByTestId("demo-footer")).toHaveText(
    "Показано 3 из 5 · В планах",
  );
});

test("search transitions debounce, show loading, cancel stale results and clear", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2024-12-10T08:00:00") });
  await page.goto("/ru/demo");
  await openSearch(page, "ru");
  await page.clock.pauseAt(new Date("2024-12-10T08:00:10"));

  const input = page.getByRole("searchbox", { name: "Название или автор" });
  const form = page.locator("form");
  const status = page.getByTestId("search-status");
  const results = page.getByTestId("search-results");
  const cards = results.getByRole("article");

  await expect(status).toHaveText("Поиск по семи образцовым книгам");
  await input.fill("Мастер");
  await expect(cards).toHaveCount(2);
  await expect(status).toHaveText("Поиск по семи образцовым книгам");
  await expect(form).toHaveAttribute("aria-busy", "false");

  await page.clock.runFor(399);
  await expect(status).toHaveText("Поиск по семи образцовым книгам");
  await page.clock.runFor(1);
  await expect(form).toHaveAttribute("aria-busy", "true");
  await expect(status).toHaveText("Ищем книги…");
  await expect(results).toHaveAttribute("aria-busy", "true");
  await expect(cards).toHaveCount(2);
  await expect
    .poll(() =>
      results.evaluate((element) => Number(getComputedStyle(element).opacity)),
    )
    .toBeLessThan(1);

  await page.clock.runFor(299);
  await expect(status).toHaveText("Ищем книги…");
  await page.clock.runFor(1);
  await expect(cards).toHaveCount(1);
  await expect(
    cards.first().getByRole("heading", { name: "Мастер и Маргарита" }),
  ).toBeVisible();
  await expect(status).toHaveText("Найдено книг · 1");
  await expect(form).toHaveAttribute("aria-busy", "false");
  await expect(results).not.toHaveAttribute("aria-busy", "true");

  await input.fill("Пикник на обочине");
  await page.clock.runFor(100);
  await input.press("Enter");
  await expect(form).toHaveAttribute("aria-busy", "true");
  await expect(cards).toHaveCount(1);
  await page.clock.runFor(300);
  await expect(
    cards.first().getByRole("heading", { name: "Пикник на обочине" }),
  ).toBeVisible();

  await input.fill("Сто лет одиночества");
  await page
    .locator("form")
    .getByRole("button", { name: "Найти", exact: true })
    .click();
  await expect(form).toHaveAttribute("aria-busy", "true");
  await page.clock.runFor(300);
  await expect(
    cards.first().getByRole("heading", { name: "Сто лет одиночества" }),
  ).toBeVisible();

  await input.fill("Дюна");
  await page
    .locator("form")
    .getByRole("button", { name: "Найти", exact: true })
    .click();
  await expect(form).toHaveAttribute("aria-busy", "true");
  await page.clock.runFor(100);
  await input.fill("Мастер");
  await expect(form).toHaveAttribute("aria-busy", "false");
  await expect(status).toHaveText("Найдено книг · 1");
  await page.clock.runFor(300);
  await expect(cards).toHaveCount(1);
  await expect(
    cards.first().getByRole("heading", { name: "Сто лет одиночества" }),
  ).toBeVisible();
  await page.clock.runFor(100);
  await expect(form).toHaveAttribute("aria-busy", "true");
  await page.clock.runFor(300);
  await expect(cards).toHaveCount(1);
  await expect(
    cards.first().getByRole("heading", { name: "Мастер и Маргарита" }),
  ).toBeVisible();

  await input.fill("");
  await expect(cards).toHaveCount(0);
  await expect(status).toHaveText("Поиск по семи образцовым книгам");

  await input.fill("Дюна");
  await page
    .locator("form")
    .getByRole("button", { name: "Найти", exact: true })
    .click();
  await expect(form).toHaveAttribute("aria-busy", "true");
  await input.fill("");
  await expect(input).toHaveValue("");
  await expect(cards).toHaveCount(0);
  await expect(form).toHaveAttribute("aria-busy", "false");
  await expect(status).toHaveText("Поиск по семи образцовым книгам");
  await page.clock.runFor(1000);
  await expect(cards).toHaveCount(0);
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
  const input = page.getByRole("searchbox", { name: "Название или автор" });
  await input.fill("Мастер");
  await input.press("Enter");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "EN", exact: true })
    .click();

  await expect(page).toHaveURL(/\/en\/demo$/);
  await expect(
    page.getByRole("heading", { name: "Find a book", level: 1, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("searchbox", { name: "Title or author" }),
  ).toHaveValue("Мастер");
  await expect(
    page.getByRole("heading", {
      name: "The Master and Margarita",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("search-status")).toHaveText("Results · 1");

  await page
    .getByRole("banner")
    .getByRole("button", { name: "Toggle theme" })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("searchbox", { name: "Title or author" }),
  ).toHaveValue("Мастер");
  await expect(
    page.getByRole("heading", { name: "Find a book", level: 1, exact: true }),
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

  const input = page.getByRole("searchbox", { name: "Title or author" });
  await expect(input).toHaveValue("Dune");
  await expect(
    page.getByTestId("search-results").getByRole("article"),
  ).toHaveCount(2);
  await expect(
    page.getByRole("heading", { name: "Dune Messiah", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("search-status")).toHaveText(
    "Search the seven sample books",
  );

  await page
    .getByRole("button", { name: "＋ Add to shelf", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "My shelf", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "All", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const cards = page.getByTestId("shelf-grid").getByRole("article");
  await expect(cards).toHaveCount(7);
  await expect(cards.first()).toHaveAttribute("data-id", "messiah");
  const coverTexts = await cards
    .first()
    .getByTestId("book-cover")
    .locator("text")
    .allTextContents();
  expect(coverTexts.slice(0, 2)).toEqual(["Dune", "Messiah"]);
  await expect(page.getByTestId("demo-footer")).toHaveText(
    "Showing 7 of 19 · All",
  );
  await expect(page.getByTestId("demo-notice")).toHaveText(
    "✓ Added Dune Messiah to “Want to read”",
  );
  await expect(page.locator('[data-metric="onShelf"]')).toHaveText("19");

  await page
    .getByRole("banner")
    .getByRole("button", { name: "Toggle theme" })
    .click();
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
  await expect(page.getByTestId("demo-footer")).toHaveText(
    "Showing 6 of 18 · All",
  );
  await expect(page.getByTestId("demo-notice")).toHaveCount(0);
});

test("the search clear control and all interactive elements use a pointer cursor", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await openSearch(page, "ru");
  const clear = page.getByRole("button", { name: "Очистить", exact: true });
  await expect(clear).toHaveCSS("cursor", "pointer");

  const notPointer = await page
    .locator(":is(header, main) :is(button:not(:disabled), a[href])")
    .evaluateAll((elements) =>
      elements
        .filter((element) => getComputedStyle(element).cursor !== "pointer")
        .map((element) =>
          (
            element.textContent ||
            element.getAttribute("aria-label") ||
            ""
          ).trim(),
        ),
    );
  expect(notPointer).toEqual([]);

  const resting = await clear.boundingBox();
  if (!resting) throw new Error("Missing clear control");
  await page.mouse.move(
    resting.x + resting.width / 2,
    resting.y + resting.height / 2,
  );
  await page.mouse.down();
  const pressed = await clear.boundingBox();
  expect(Math.abs((pressed?.y ?? 0) - resting.y)).toBeLessThan(2);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth === window.innerWidth,
    ),
  ).toBe(true);
  await page.mouse.up();

  await expect(
    page.getByRole("searchbox", { name: "Название или автор" }),
  ).toHaveValue("");
  await expect(
    page.getByTestId("search-results").getByRole("article"),
  ).toHaveCount(0);
  await expect(page.getByTestId("search-status")).toHaveText(
    "Поиск по семи образцовым книгам",
  );
});

test("adding a book respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru/demo");
  await openSearch(page, "ru");
  await page.getByRole("button", { name: "＋ На полку", exact: true }).click();

  const card = page.locator('[data-id="messiah"]');
  await expect(card).toBeVisible();
  expect(await card.evaluate((element) => element.getAnimations().length)).toBe(
    0,
  );
  await expect(page.getByTestId("demo-footer")).toHaveText(
    "Показано 7 из 19 · Все",
  );
  await expect(page.getByTestId("demo-notice")).toHaveText(
    "✓ «Дюна: Мессия» добавлена в планы",
  );
});
