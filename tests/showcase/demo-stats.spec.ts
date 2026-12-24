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

async function openStats(
  page: import("@playwright/test").Page,
  locale: "ru" | "en",
) {
  await page
    .getByRole("banner")
    .getByRole("button", {
      name: locale === "ru" ? "Статистика" : "Stats",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: locale === "ru" ? "Мой 2026 год в книгах" : "2026 in books",
      level: 1,
      exact: true,
    }),
  ).toBeVisible();
}

test("the Russian visitor opens stats and expands the year preview with the API blocked", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await expect(page.getByRole("heading", { name: "Моя полка" })).toBeVisible();
  await openStats(page, "ru");

  const stats = page.getByTestId("stats-grid");
  await expect(
    stats.getByRole("heading", { name: "Цель года · 60%" }),
  ).toBeVisible();
  await expect(stats.getByText("12 из 20 книг")).toBeVisible();
  await expect(
    stats.getByText("Осталось 8 книг · 22 дня до конца года"),
  ).toBeVisible();
  await expect(
    stats.getByRole("heading", { name: "Книга года" }),
  ).toBeVisible();
  await expect(stats.getByText("Мастер и Маргарита")).toBeVisible();
  await expect(
    stats.getByRole("heading", { name: "Прочитано по месяцам" }),
  ).toBeVisible();
  await expect(stats.getByRole("heading", { name: "Жанры" })).toBeVisible();
  await expect(stats.getByText("Фантастика")).toBeVisible();
  await expect(stats.getByText("Детективы")).toBeVisible();
  await expect(stats.getByTestId("month-bar")).toHaveCount(12);
  expect(await stats.getByTestId("stats-track-fill").count()).toBe(5);

  const bars = stats.getByTestId("month-bar");
  expect(
    await bars.evaluateAll((items) =>
      items.map((item) => item.getAttribute("data-count")),
    ),
  ).toEqual(["1", "2", "0", "1", "2", "1", "0", "1", "2", "1", "0", "1"]);
  const monthLabels = await stats
    .getByTestId("month-label")
    .evaluateAll((items) => items.map((item) => item.textContent?.trim()));
  expect(monthLabels).toEqual([
    "Янв",
    "Фев",
    "Мар",
    "Апр",
    "Май",
    "Июн",
    "Июл",
    "Авг",
    "Сен",
    "Окт",
    "Ноя",
    "Дек",
  ]);

  const toggle = page
    .getByRole("banner")
    .getByRole("button", { name: "Статистика" });
  await expect(toggle).toHaveAttribute("aria-current", "page");
  const preview = page.getByRole("button", {
    name: "Показать карточку года",
    exact: true,
  });
  await expect(page.getByTestId("year-card")).toHaveCount(0);

  await preview.click();
  const card = page.getByTestId("year-card");
  await expect(card).toBeVisible();
  await expect(card.getByText("BOOK TRACKER", { exact: true })).toBeVisible();
  await expect(
    card.getByRole("heading", { name: "Мой 2026 год в книгах" }),
  ).toBeVisible();
  await expect(card).toContainText("12 книг");
  await expect(card).toContainText(/3\s*480/);
  await expect(card).toContainText("страниц");
  await expect(card.getByText("Средняя оценка 4,3 · Фантастика")).toBeVisible();
  await expect(card.getByText("Книга года")).toBeVisible();
  await expect(
    card.getByRole("heading", { name: "Мастер и Маргарита" }),
  ).toBeVisible();
  await expect(page.getByText("Только превью")).toBeVisible();
  await expect(page.getByTestId("stats-grid")).toHaveCount(0);

  await page.getByRole("button", { name: "К статистике", exact: true }).click();
  await expect(page.getByTestId("stats-grid")).toBeVisible();
  await expect(page.getByTestId("year-card")).toHaveCount(0);
});

test("the mobile chart has two rows of six readable months", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru/demo");
  await openStats(page, "ru");

  const labels = page.getByTestId("month-label");
  await expect(labels).toHaveCount(12);
  const rows = await labels.evaluateAll((items) =>
    items.map((item) => Math.round(item.getBoundingClientRect().top)),
  );
  const uniqueRows = [...new Set(rows)];
  expect(uniqueRows).toHaveLength(2);
  expect(rows.filter((row) => row === uniqueRows[0])).toHaveLength(6);
  expect(rows.filter((row) => row === uniqueRows[1])).toHaveLength(6);
  expect(uniqueRows[1]).toBeGreaterThan(uniqueRows[0]);

  const heights = await page
    .getByTestId("month-bar-fill")
    .evaluateAll((items) =>
      items.map((item) => Math.round(item.getBoundingClientRect().height)),
    );
  expect(heights[1]).toBeGreaterThan(heights[0]);
  expect(heights[0]).toBeGreaterThan(heights[2]);
  expect(
    await page.locator("html").evaluate((root) => root.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("language and theme switches keep the stats screen and open year preview", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await openStats(page, "ru");
  await page
    .getByRole("button", { name: "Показать карточку года", exact: true })
    .click();
  const card = page.getByTestId("year-card");
  await expect(card).toBeVisible();
  const cardColor = await card.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  expect(cardColor).toBe("rgb(32, 62, 52)");

  await page
    .getByRole("banner")
    .getByRole("link", { name: "EN", exact: true })
    .click();
  await expect(page).toHaveURL(/\/en\/demo$/);
  await expect(
    page.getByRole("heading", { name: "2026 in books", level: 1, exact: true }),
  ).toBeVisible();
  await expect(card).toBeVisible();
  await expect(
    card.getByRole("heading", { name: "My 2026 in books" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Back to stats" }),
  ).toBeVisible();
  await expect(page.getByText("Preview only")).toBeVisible();
  expect(
    await card.evaluate((element) => getComputedStyle(element).backgroundColor),
  ).toBe(cardColor);

  await page
    .getByRole("banner")
    .getByRole("button", { name: "Toggle theme" })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(card).toBeVisible();
  expect(
    await card.evaluate((element) => getComputedStyle(element).backgroundColor),
  ).toBe(cardColor);
  await page
    .getByRole("banner")
    .getByRole("link", { name: "RU", exact: true })
    .click();
  await expect(card).toBeVisible();
  await expect(page.getByText("Только превью")).toBeVisible();
});

test("reload resets the demo to the shelf while keeping the explicit theme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/en/demo");
  await openStats(page, "en");
  await page
    .getByRole("button", { name: "Preview year in books", exact: true })
    .click();
  await expect(page.getByTestId("year-card")).toBeVisible();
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
    page.getByRole("heading", { name: "My shelf", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("year-card")).toHaveCount(0);
  await openStats(page, "en");
  await expect(
    page.getByRole("button", { name: "Preview year in books", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("year-card")).toHaveCount(0);
});

test("bars, tracks and the year preview animate unless reduced motion is requested", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await openStats(page, "ru");
  expect(
    await page
      .getByTestId("month-bar-fill")
      .first()
      .evaluate((element) => element.getAnimations().length),
  ).toBeGreaterThan(0);
  expect(
    await page
      .getByTestId("stats-track-fill")
      .first()
      .evaluate((element) => element.getAnimations().length),
  ).toBeGreaterThan(0);

  await page
    .getByRole("button", { name: "Показать карточку года", exact: true })
    .click();
  const card = page.getByTestId("year-card");
  await expect(card).toBeVisible();
  expect(
    await card.evaluate((element) => element.getAnimations().length),
  ).toBeGreaterThan(0);
  expect(
    await card
      .getByTestId("book-cover")
      .evaluate((element) => element.getAnimations().length),
  ).toBeGreaterThan(0);
});

test("reduced motion keeps stats and the year preview readable and interactive", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru/demo");
  await openStats(page, "ru");

  expect(
    await page
      .getByTestId("month-bar-fill")
      .first()
      .evaluate((element) => element.getAnimations().length),
  ).toBe(0);
  expect(
    await page
      .getByTestId("stats-track-fill")
      .first()
      .evaluate((element) => element.getAnimations().length),
  ).toBe(0);
  await expect(page.getByText("12 из 20 книг")).toBeVisible();
  await expect(page.getByText("Мастер и Маргарита")).toBeVisible();

  await page
    .getByRole("button", { name: "Показать карточку года", exact: true })
    .click();
  const card = page.getByTestId("year-card");
  await expect(card).toBeVisible();
  expect(await card.evaluate((element) => element.getAnimations().length)).toBe(
    0,
  );
  await expect(card).toContainText("12 книг");
  await page.getByRole("button", { name: "К статистике", exact: true }).click();
  await expect(page.getByTestId("year-card")).toHaveCount(0);
});
