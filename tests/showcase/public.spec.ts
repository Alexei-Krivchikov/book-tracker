import { expect, test as base, type Locator } from "@playwright/test";

async function measurePositions(locators: Locator[]) {
  const groups = await Promise.all(
    locators.map((locator) =>
      locator.evaluateAll((items) =>
        items.map((item) => {
          const { x, y, width, height } = item.getBoundingClientRect();
          return [x, y, width, height].map((value) => Math.round(value));
        }),
      ),
    ),
  );
  return groups.flat();
}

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

for (const { locale, signIn, title, email, openDemo } of [
  {
    locale: "ru",
    signIn: "Войти",
    title: "Вход",
    email: "Электронная почта",
    openDemo: "Открыть демо без регистрации",
  },
  {
    locale: "en",
    signIn: "Sign in",
    title: "Sign in",
    email: "Email",
    openDemo: "Open demo without signing up",
  },
]) {
  test(`the ${locale} landing and demo open the localized sign-in form`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);

    for (const entry of ["landing", "demo"]) {
      await test.step(`Open sign-in from the ${entry}`, async () => {
        await page.getByRole("link", { name: signIn, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`/${locale}/login$`));
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(
          page.getByRole("heading", { name: title, exact: true }),
        ).toBeVisible();
        await expect(
          page.getByRole("textbox", { name: email, exact: true }),
        ).toBeVisible();
        if (entry === "landing") {
          await page
            .getByRole("link", { name: "Book Tracker", exact: true })
            .click();
          await page.getByRole("link", { name: openDemo, exact: true }).click();
        }
      });
    }
  });
}

test("the sign-in spread keeps the demo accessible on desktop and phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/ru/login");
  const main = page.getByRole("main");
  const title = main.getByRole("heading", { name: "Вход", exact: true });
  const context = main.getByRole("heading", {
    name: "Личная библиотека",
    exact: true,
  });
  const demo = main.getByRole("link", { name: "Открыть демо" });

  await expect(context).toBeVisible();
  await expect(demo).toHaveAttribute("href", "/ru/demo");
  const [contextBounds, titleBounds] = await Promise.all([
    context.boundingBox(),
    title.boundingBox(),
  ]);
  if (!contextBounds || !titleBounds) throw new Error("Missing sign-in spread");
  expect(contextBounds.x + contextBounds.width).toBeLessThan(titleBounds.x);

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(context).toBeHidden();
    await expect(title).toBeVisible();
    await expect(demo).toBeVisible();
    const [demoBounds, submitBounds] = await Promise.all([
      demo.boundingBox(),
      main.getByRole("button", { name: "Войти", exact: true }).boundingBox(),
    ]);
    if (!demoBounds || !submitBounds) throw new Error("Missing mobile actions");
    expect(demoBounds.y).toBeGreaterThan(submitBounds.y + submitBounds.height);
    expect(
      await page.locator("html").evaluate((root) => root.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }

  await demo.click();
  await expect(page).toHaveURL("/ru/demo");
});

test("the public root temporarily redirects an English browser to the Russian landing", async ({
  page,
  request,
}) => {
  const response = await request.get("/", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(new URL(response.headers().location, response.url()).pathname).toBe(
    "/ru",
  );

  await page.goto("/");
  await expect(page).toHaveURL(/\/ru$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(
    page.getByRole("heading", { name: /Личная библиотека/ }),
  ).toBeVisible();
});

test("the Russian landing exposes localized metadata and opens the Russian shelf", async ({
  page,
}) => {
  await page.goto("/ru");
  await expect(page).toHaveTitle(
    "Личная библиотека для ваших книг | Book Tracker",
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /Находите книги/,
  );
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
    "content",
    "ru_RU",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/ru$/,
  );
  for (const [language, path] of [
    ["ru", "ru"],
    ["en", "en"],
    ["x-default", "ru"],
  ]) {
    await expect(page.locator(`link[hreflang="${language}"]`)).toHaveAttribute(
      "href",
      new RegExp(`/${path}$`),
    );
  }
  await expect(
    page.getByRole("link", { name: "Войти", exact: true }),
  ).toHaveAttribute("href", "/ru/login");
  await page
    .getByRole("link", { name: "Открыть демо без регистрации" })
    .click();
  await expect(page).toHaveURL(/\/ru\/demo$/);
  await expect(
    page.getByText("Демо · образцовые данные", { exact: true }),
  ).toBeVisible();
});

test("the English landing opens its sample shelf and language changes keep its filter", async ({
  page,
}) => {
  await page.goto("/ru");
  // The dev server keeps the old canonical link when the click beats hydration.
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle(
    "A personal library for your books | Book Tracker",
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /Find books/,
  );
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
    "content",
    "en_US",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/en$/,
  );
  for (const [language, path] of [
    ["ru", "ru"],
    ["en", "en"],
    ["x-default", "ru"],
  ]) {
    await expect(page.locator(`link[hreflang="${language}"]`)).toHaveAttribute(
      "href",
      new RegExp(`/${path}$`),
    );
  }
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/en/login",
  );
  await page
    .getByRole("link", { name: "Open demo without signing up" })
    .click();
  await expect(page).toHaveURL(/\/en\/demo$/);
  await expect(
    page.getByText("Demo · sample data", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Read", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(3);
  await page.getByRole("link", { name: "RU", exact: true }).click();
  await expect(page).toHaveURL(/\/ru\/demo$/);
  await expect(
    page.getByRole("button", { name: "Прочитано", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("heading", { name: "Дюна", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Все", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("article")).toHaveCount(6);
});

test("the shelf follows the device theme until an explicit choice survives reload", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/en/demo");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(28, 27, 25)",
  );
  await expect(page.locator("html")).not.toHaveAttribute("data-theme");
  await page.getByRole("button", { name: "Reading", exact: true }).click();
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(246, 241, 231)",
  );
  await expect(
    page.getByRole("button", { name: "Reading", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const response = await context.request.get("/en/demo");
  expect(await response.text()).toMatch(
    /<html[^>]+lang="en"[^>]+data-theme="light"/,
  );
  await page.reload();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(246, 241, 231)",
  );
  await expect(
    page.getByRole("button", { name: "All", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("the shelf fits six books on desktop and a two-by-two filter grid on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru/demo");
  const rowPositions = (items: HTMLElement[]) =>
    items.map((item) => item.getBoundingClientRect().top);
  const books = page.getByRole("article");
  expect(new Set(await books.evaluateAll(rowPositions)).size).toBe(1);

  await page.setViewportSize({ width: 390, height: 844 });
  const positions = await books.evaluateAll(rowPositions);
  expect(positions).toHaveLength(6);
  expect(positions[0]).toBe(positions[1]);
  expect(new Set(positions).size).toBe(3);
  const filters = await page
    .getByRole("group", { name: "Фильтр полки" })
    .getByRole("button")
    .evaluateAll(rowPositions);
  expect(filters[0]).toBe(filters[1]);
  expect(filters[2]).toBe(filters[3]);
  expect(filters[0]).toBeLessThan(filters[2]);
  expect(
    await page.locator("html").evaluate((root) => root.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("filtering a shelf does not move the header when scrolling is no longer needed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1150 });
  await page.goto("/ru/demo");
  const controls = page.getByRole("navigation", { name: "Язык" });
  const start = await controls.boundingBox();
  const documentHeight = () =>
    page.locator("html").evaluate((root) => root.scrollHeight);
  expect(await documentHeight()).toBeGreaterThan(1150);
  await page.getByRole("button", { name: "Читаю", exact: true }).click();
  await expect.poll(documentHeight).toBe(1150);
  expect(await controls.boundingBox()).toEqual(start);
});

test("an explicit theme renders with JavaScript disabled", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    colorScheme: "dark",
    baseURL,
  });
  try {
    await context.addCookies([
      { name: "book-tracker-theme", value: "light", url: baseURL! },
    ]);
    const page = await context.newPage();
    await page.goto("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(246, 241, 231)",
    );
  } finally {
    await context.close();
  }
});

for (const width of [390, 931]) {
  test(`switching language keeps the landing layout stable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/ru");
    await page.evaluate(() => document.fonts.ready);

    const main = page.getByRole("main");
    const positions = () =>
      measurePositions([
        page.getByRole("navigation", { name: /^(Язык|Language)$/ }),
        main.getByText(/Алексей Кривчиков|Alexei Krivchikov/),
        main.getByRole("heading", { level: 1 }),
        main.getByText(/Находите книги|Find books/),
        main.getByRole("link", {
          name: /Открыть демо без регистрации|Open demo without signing up/,
        }),
        main.getByRole("link", { name: "GitHub", exact: true }),
        main.getByTestId("landing-preview"),
        main.getByRole("region", { name: /^(Возможности|Features)$/ }),
        main.locator("footer"),
      ]);

    const russian = await positions();
    await page.getByRole("link", { name: "EN", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "A personal library for your books" }),
    ).toBeVisible();
    expect(await positions()).toEqual(russian);

    await page.getByRole("link", { name: "RU", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Личная библиотека для ваших книг" }),
    ).toBeVisible();
    expect(await positions()).toEqual(russian);
  });
}

test("the language indicator is round and centered in both positions", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru");

  for (const language of ["RU", "EN"]) {
    if (language === "EN")
      await page.getByRole("link", { name: language, exact: true }).click();
    const active = page.getByRole("link", { name: language, exact: true });
    await expect(active).toHaveAttribute("aria-current", "page");

    const indicator = await active.evaluate((link) => {
      const control = link.parentElement!;
      const style = getComputedStyle(control, "::before");
      const pillWidth = Number.parseFloat(style.width);
      const pillHeight = Number.parseFloat(style.height);
      const translation = new DOMMatrixReadOnly(
        style.transform === "none" ? undefined : style.transform,
      );
      const outer = control.getBoundingClientRect();
      const cell = link.getBoundingClientRect();
      return {
        shape: Math.abs(pillWidth - pillHeight),
        x: Math.abs(
          outer.left +
            control.clientLeft +
            Number.parseFloat(style.left) +
            translation.e +
            pillWidth / 2 -
            (cell.left + cell.width / 2),
        ),
        y: Math.abs(
          outer.top +
            control.clientTop +
            Number.parseFloat(style.top) +
            translation.f +
            pillHeight / 2 -
            (cell.top + cell.height / 2),
        ),
      };
    });
    expect(indicator.shape).toBeLessThan(0.1);
    expect(indicator.x).toBeLessThan(1);
    expect(indicator.y).toBeLessThan(1);
  }
});

for (const width of [390, 931]) {
  test(`switching language keeps the demo shelf stable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 625 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/ru/demo");
    await page.evaluate(() => window.scrollTo(0, 6));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(6);

    const main = page.getByRole("main");
    const grid = main.getByTestId("shelf-grid");
    const positions = () =>
      measurePositions([
        main.getByTestId("shelf-metrics"),
        main
          .getByRole("group", { name: /^(Фильтр полки|Shelf filter)$/ })
          .getByRole("button"),
        grid,
        grid.getByRole("article"),
        main.getByRole("status"),
      ]);

    const russian = await positions();
    await page.getByRole("link", { name: "EN", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "My shelf", exact: true }),
    ).toBeVisible();
    expect(await positions()).toEqual(russian);

    await page.getByRole("link", { name: "RU", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Моя полка", exact: true }),
    ).toBeVisible();
    expect(await positions()).toEqual(russian);
  });
}

test("the English demo signs its own URL and the matching language URLs", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  // The dev server keeps the old canonical link when the click beats hydration.
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/demo$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/en\/demo$/,
  );
  for (const [language, path] of [
    ["ru", "ru"],
    ["en", "en"],
    ["x-default", "ru"],
  ]) {
    await expect(page.locator(`link[hreflang="${language}"]`)).toHaveAttribute(
      "href",
      new RegExp(`/${path}/demo$`),
    );
  }
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/en/login",
  );
});

test("returning to the demo keeps the shelf filter until reload", async ({
  page,
}) => {
  await page.goto("/ru/demo");
  await page.getByRole("button", { name: "Прочитано", exact: true }).click();
  await expect(page.getByTestId("demo-footer")).toHaveText(
    "Показано 3 из 12 · Прочитано",
  );
  await page.getByRole("link", { name: "Book Tracker", exact: true }).click();
  await expect(page).toHaveURL(/\/ru$/);
  await page
    .getByRole("link", { name: "Открыть демо без регистрации" })
    .click();
  await expect(
    page.getByRole("button", { name: "Прочитано", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("demo-footer")).toHaveText(
    "Показано 3 из 12 · Прочитано",
  );
  await page.reload();
  await expect(page.getByTestId("demo-footer")).toHaveText(
    "Показано 6 из 18 · Все",
  );
});

test("sitemap and robots expose public localized pages and close private routes", async ({
  request,
}) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["content-type"]).toContain("xml");
  const xml = await sitemap.text();
  for (const path of ["/ru", "/en", "/ru/demo", "/en/demo"]) {
    expect(xml).toContain(`<loc>https://book-tracker-ten-swart.vercel.app${path}</loc>`);
  }
  expect(xml).toContain('hreflang="ru"');
  expect(xml).toContain('hreflang="en"');
  expect(xml).toContain('hreflang="x-default"');
  for (const path of ["/ru/books", "/en/books", "/ru/library", "/en/library", "/ru/login"]) {
    expect(xml).not.toContain(path);
  }

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const text = await robots.text();
  expect(text).toContain("Sitemap: https://book-tracker-ten-swart.vercel.app/sitemap.xml");
  expect(text).toContain("Allow: /ru/demo");
  expect(text).toContain("Allow: /en/demo");
  for (const path of [
    "/ru/books",
    "/en/books",
    "/ru/library",
    "/en/library",
    "/ru/login",
    "/en/login",
    "/design-kit",
    "/api/",
  ]) {
    expect(text).toContain(`Disallow: ${path}`);
  }
});

test("private and utility pages are noindex in delivered HTML", async ({ page }) => {
  for (const path of ["/ru/login", "/en/login", "/design-kit"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }

  await page.goto("/ru/books");
  await expect(page).toHaveURL("/ru/login?next=%2Fru%2Fbooks");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  const publicResponse = await page.context().request.get("/ru");
  expect(await publicResponse.text()).not.toContain("noindex");
});
