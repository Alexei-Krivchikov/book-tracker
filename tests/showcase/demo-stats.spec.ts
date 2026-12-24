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

async function openStats(
  page: import("@playwright/test").Page,
  locale: "ru" | "en",
) {
  await page
    .getByRole("navigation", {
      name: locale === "ru" ? "Разделы демо" : "Demo sections",
    })
    .getByRole("button", {
      name: locale === "ru" ? "Статистика" : "Stats",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: locale === "ru" ? "Статистика чтения" : "Reading stats",
      exact: true,
    }),
  ).toBeVisible();
}

test("the Russian visitor opens stats and expands the year card with the API blocked", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await expect(page.getByRole("heading", { name: "Моя полка" })).toBeVisible();
  await openStats(page, "ru");

  await expect(page.getByText("12 из 20 книг")).toBeVisible();
  await expect(page.getByText("Осталось до цели: 8")).toBeVisible();
  await expect(page.getByTestId("goal-ring")).toHaveAttribute(
    "aria-label",
    "12 из 20 книг",
  );
  await expect(page.getByTestId("goal-ring")).toContainText("60%");
  const bestBook = page.getByTestId("best-book");
  await expect(bestBook.getByText("Мастер и Маргарита")).toBeVisible();
  await expect(
    bestBook.getByRole("img", { name: "Оценка 5 из 5" }),
  ).toBeVisible();

  const bars = page.getByTestId("month-bar");
  await expect(bars).toHaveCount(12);
  expect(
    await bars.evaluateAll((items) =>
      items.map((item) => item.getAttribute("data-count")),
    ),
  ).toEqual(["1", "2", "0", "1", "2", "1", "0", "1", "2", "1", "0", "1"]);
  const monthLabels = await bars.evaluateAll((items) =>
    items.map((item) => (item.lastElementChild?.textContent ?? "").trim()),
  );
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
  await expect(page.getByTestId("monthly-chart")).toHaveAttribute(
    "aria-label",
    /Книги по месяцам: Янв: 1, Фев: 2.*Всего: 12\./,
  );

  const toggle = page.locator('[aria-controls="year-card-preview"]');
  await expect(toggle).toHaveText("Показать карточку года");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByTestId("year-card")).toHaveCount(0);

  await toggle.click();
  const card = page.getByTestId("year-card");
  await expect(card).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveText("Скрыть карточку года");
  await expect(
    card.getByRole("heading", { name: "Мой читательский год — 2026" }),
  ).toBeVisible();
  await expect(card).toContainText("Образцовая сводка чтения");
  await expect(card).toContainText("Книг прочитано");
  await expect(card).toContainText(/3\s*480/);
  await expect(card).toContainText("4,3");
  await expect(card).toContainText("12 из 20");
  await expect(card.getByText("Мастер и Маргарита")).toBeVisible();

  await toggle.click();
  await expect(page.getByTestId("year-card")).toHaveCount(0);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("the mobile chart has two rows of six readable months", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ru/demo");
  await openStats(page, "ru");

  const bars = page.getByTestId("month-bar");
  await expect(bars).toHaveCount(12);
  const rows = await bars.evaluateAll((items) =>
    items.map((item) => {
      const label = item.lastElementChild;
      const rect = label?.getBoundingClientRect();
      return Math.round(rect?.top ?? -1);
    }),
  );
  const uniqueRows = [...new Set(rows)];
  expect(uniqueRows).toHaveLength(2);
  expect(rows.filter((row) => row === uniqueRows[0])).toHaveLength(6);
  expect(rows.filter((row) => row === uniqueRows[1])).toHaveLength(6);
  expect(uniqueRows[1]).toBeGreaterThan(uniqueRows[0]);

  const heights = await bars.evaluateAll((items) =>
    items.map((item) => {
      const fill = item.querySelector('[data-testid="month-bar-fill"]');
      return Math.round(fill?.getBoundingClientRect().height ?? 0);
    }),
  );
  expect(heights[4]).toBeGreaterThan(heights[3]);
  expect(heights[3]).toBeGreaterThan(heights[2]);
  expect(
    await page.locator("html").evaluate((root) => root.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("language and theme switches keep the stats screen and open year card", async ({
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
  const coverColor = await page
    .getByTestId("best-book")
    .getByTestId("book-cover")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(cardColor).toBe("rgb(246, 241, 231)");
  expect(coverColor).toBe("rgb(32, 35, 48)");

  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/demo$/);
  await expect(
    page.getByRole("heading", { name: "Reading stats", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Hide year card" }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(card).toBeVisible();
  await expect(
    card.getByRole("heading", { name: "My reading year — 2026" }),
  ).toBeVisible();
  await expect(page.getByText("12 of 20 books")).toBeVisible();
  await expect(page.getByText("Jan", { exact: true })).toBeVisible();
  await expect(page.getByText("Dec", { exact: true })).toBeVisible();
  expect(
    await card.evaluate((element) => getComputedStyle(element).backgroundColor),
  ).toBe(cardColor);
  expect(
    await page
      .getByTestId("best-book")
      .getByTestId("book-cover")
      .evaluate((element) => getComputedStyle(element).backgroundColor),
  ).toBe(coverColor);

  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(card).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Reading stats", exact: true }),
  ).toBeVisible();
  expect(
    await card.evaluate((element) => getComputedStyle(element).backgroundColor),
  ).toBe(cardColor);
  expect(
    await page
      .getByTestId("best-book")
      .getByTestId("book-cover")
      .evaluate((element) => getComputedStyle(element).backgroundColor),
  ).toBe(coverColor);
});

test("reload resets the demo to the shelf while keeping the explicit theme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/en/demo");
  await openStats(page, "en");
  await page
    .getByRole("button", { name: "Show year card", exact: true })
    .click();
  await expect(page.getByTestId("year-card")).toBeVisible();
  await page.getByRole("button", { name: "Toggle theme" }).click();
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
    page.getByRole("button", { name: "Show year card", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByTestId("year-card")).toHaveCount(0);
});

test("bars, progress and the year card animate unless reduced motion is requested", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await openStats(page, "ru");
  expect(
    await page
      .getByTestId("month-bar-fill")
      .first()
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toContain("bar-grow");
  expect(
    await page
      .locator('[data-testid="goal-ring"] circle')
      .last()
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toContain("ring-fill");
  await page
    .getByRole("button", { name: "Показать карточку года", exact: true })
    .click();
  expect(
    await page
      .getByTestId("year-card")
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toContain("card-reveal");
});

test("reduced motion keeps stats and the year card readable and interactive", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru/demo");
  await openStats(page, "ru");

  expect(
    await page
      .getByTestId("month-bar-fill")
      .first()
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
  expect(
    await page
      .locator('[data-testid="goal-ring"] circle')
      .last()
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
  await expect(page.getByText("12 из 20 книг")).toBeVisible();
  await expect(page.getByText("Мастер и Маргарита")).toBeVisible();

  const toggle = page.getByRole("button", {
    name: "Показать карточку года",
    exact: true,
  });
  await toggle.click();
  const card = page.getByTestId("year-card");
  await expect(card).toBeVisible();
  expect(
    await card.evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
  await expect(card).toContainText("12 из 20");
  await page
    .getByRole("button", { name: "Скрыть карточку года", exact: true })
    .click();
  await expect(page.getByTestId("year-card")).toHaveCount(0);
});
