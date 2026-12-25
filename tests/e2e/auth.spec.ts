import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

import { registerReader } from "./auth-fixtures";

test.describe("before the sign-in form hydrates", () => {
  test.use({ javaScriptEnabled: false });

  test("the browser cannot submit credentials without the sign-in handler", async ({ page }) => {
    await page.goto("/en/login");
    const form = page.getByRole("main").locator("form");
    await expect(form).toHaveAttribute("method", "post");
    await expect(form.getByLabel("Email")).toBeDisabled();
    await expect(form.getByLabel("Password")).toBeDisabled();
    await expect(form.getByRole("button", { name: "Sign in", exact: true })).toBeDisabled();
  });
});

async function holdSignIn(page: Page) {
  let release!: () => void;
  const delay = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/bff/auth/web-session", async (route) => {
    if (route.request().method() === "POST") await delay;
    await route.continue();
  });
  return release;
}

for (const copy of [
  {
    locale: "ru",
    emailLabel: "Электронная почта",
    passwordLabel: "Пароль",
    signIn: "Войти",
    register: "Зарегистрироваться",
    switchMode: "Создать аккаунт",
    switchToLogin: "Уже есть аккаунт",
    waiting: "Входим…",
    invalidEmail: "Некорректный email",
    credentialsError: "Неверный email или пароль",
    library: "Библиотека",
    signOut: "Выйти",
  },
  {
    locale: "en",
    emailLabel: "Email",
    passwordLabel: "Password",
    signIn: "Sign in",
    register: "Create account",
    switchMode: "Create an account",
    switchToLogin: "Already have an account?",
    waiting: "Signing in…",
    invalidEmail: "Enter a valid email address",
    credentialsError: "Incorrect email or password",
    library: "Library",
    signOut: "Sign out",
  },
]) {
  const {
    locale,
    emailLabel,
    passwordLabel,
    signIn,
    register,
    switchMode,
    waiting,
  } = copy;
  test(`anonymous ${locale} library visitors sign in and return to the library`, async ({
    page,
    request,
  }) => {
    const { email, password } = await registerReader(request);

    await page.goto(`/${locale}/library`);
    await expect(page).toHaveURL(`/${locale}/login?next=%2F${locale}%2Flibrary`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await page.getByLabel(emailLabel).fill(email);
    await page.getByLabel(passwordLabel).fill(password);
    await page.getByRole("button", { name: signIn, exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/library`);

    await page.goto(`/${locale}/login`);
    await expect(page).toHaveURL(`/${locale}/books`);
    await page.getByRole("link", { name: copy.library, exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/library`);
    await page.getByRole("button", { name: copy.signOut }).click();
    await expect(page).toHaveURL(`/${locale}/login`);
  });

  test(`a new reader can register in ${locale} and opens search already signed in`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/login`);
    await page.getByRole("button", { name: switchMode, exact: true }).click();
    await page
      .getByLabel(emailLabel)
      .fill(`reader-${randomUUID()}@example.test`);
    await page.getByLabel(passwordLabel).fill(randomUUID());
    await page.getByRole("button", { name: register, exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/books`);
  });

  for (const width of [390, 700, 1280]) {
    test(`keeps the ${locale} auth layout steady when switching mode or language at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
      await page.goto(`/${locale}/login`);
      await page.evaluate(() => document.fonts.ready);
      const main = page.getByRole("main");
      const switchToRegister = main.getByRole("button", {
        name: switchMode,
        exact: true,
      });
      const switchToLogin = main.getByRole("button", {
        name: copy.switchToLogin,
        exact: true,
      });
      const illustration = main.getByRole("heading", { level: 2 });
      const currentLanguage = page.getByRole("link", {
        name: locale.toUpperCase(),
        exact: true,
      });
      const otherLanguage = page.getByRole("link", {
        name: locale === "ru" ? "EN" : "RU",
        exact: true,
      });
      const layout = async () => {
        const controls = await Promise.all([
          main.getByRole("heading", { level: 1 }).boundingBox(),
          main.locator('button[type="button"]').boundingBox(),
          main.locator('input[type="email"]').boundingBox(),
          main.locator('input[type="password"]').boundingBox(),
          main.locator('button[type="submit"]').boundingBox(),
          main.getByRole("link").boundingBox(),
        ]);
        return {
          controls,
          illustration: (await illustration.isVisible())
            ? await illustration.boundingBox()
            : null,
        };
      };

      const initial = await layout();
      const switchLanguage = async (target: typeof currentLanguage) => {
        await target.click();
        await expect(target).toHaveAttribute("aria-current", "page");
        expect(await layout()).toEqual(initial);
      };
      await switchLanguage(otherLanguage);
      await switchLanguage(currentLanguage);
      await switchToRegister.click();
      await expect(switchToLogin).toBeVisible();
      expect(await layout()).toEqual(initial);
      await switchLanguage(otherLanguage);
      await switchLanguage(currentLanguage);
      await expect(switchToLogin).toBeVisible();
      await switchToLogin.click();
      await expect(switchToRegister).toBeVisible();
      expect(await layout()).toEqual(initial);
    });
  }

  for (const width of [390, 1280]) {
    for (const colorScheme of ["light", "dark"] as const) {
      test(`keeps the ${locale} form steady at ${width}px in ${colorScheme} mode`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.goto(`/${locale}/login`);
        await page.evaluate(() => document.fonts.ready);
        const main = page.getByRole("main");
        const email = main.getByLabel(emailLabel);
        const password = main.getByLabel(passwordLabel);
        const submit = main.getByRole("button", { name: signIn, exact: true });
        const mode = main.getByRole("button", {
          name: switchMode,
          exact: true,
        });
        const progress = main.getByRole("button", {
          name: waiting,
          exact: true,
        });
        const positions = (button = submit) =>
          Promise.all(
            [email, password, button, mode].map((control) =>
              control.boundingBox(),
            ),
          );

        await expect(page.locator("body")).toHaveCSS(
          "background-color",
          colorScheme === "dark" ? "rgb(28, 27, 25)" : "rgb(246, 241, 231)",
        );
        expect(
          await page.locator("html").evaluate((root) => root.scrollWidth),
        ).toBeLessThanOrEqual(width);
        const initial = await positions();
        for (const target of initial) {
          expect(target?.height).toBeGreaterThanOrEqual(44);
        }
        const [emailBox, passwordBox, submitBox] = initial;
        if (!emailBox || !passwordBox || !submitBox)
          throw new Error("Missing auth controls");
        expect(
          passwordBox.y - (emailBox.y + emailBox.height),
        ).toBeLessThanOrEqual(55);
        expect(
          submitBox.y - (passwordBox.y + passwordBox.height),
        ).toBeLessThanOrEqual(32);
        await email.press("Tab");
        await expect(password).toBeFocused();
        await expect(password).toHaveCSS("outline-width", "2px");

        await submit.click();
        await expect(
          main.getByRole("alert").filter({ hasText: copy.invalidEmail }),
        ).toBeVisible();
        expect(await positions()).toEqual(initial);

        const release = await holdSignIn(page);
        try {
          await email.fill(`missing-${randomUUID()}@example.test`);
          await password.fill("not-the-password");
          await submit.click();
          await expect(progress).toBeDisabled();
          await expect(mode).toBeDisabled();
          expect(await positions(progress)).toEqual(initial);
        } finally {
          release();
        }

        await expect(main.getByRole("alert")).toHaveText(copy.credentialsError);
        await expect(password).toHaveValue("not-the-password");
        await expect(submit).toBeEnabled();
        expect(await positions()).toEqual(initial);
        if (
          (locale === "ru" && width === 1280 && colorScheme === "light") ||
          (locale === "en" && width === 390 && colorScheme === "dark")
        ) {
          await page.screenshot({
            path: test.info().outputPath("sign-in-error.png"),
          });
        }
      });
    }
  }
}

test("switching auth mode or language keeps the email and clears the password and errors", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/ru/login");
  const form = page.getByRole("main");
  await page.getByRole("button", { name: "Переключить тему" }).click();
  await page.getByLabel("Электронная почта").fill("reader@example.test");
  await page.getByLabel("Пароль").fill("short");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(form.getByRole("alert")).toHaveText("Минимум 6 символов");

  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await expect(page.getByLabel("Пароль")).toBeEmpty();
  await expect(form.getByRole("alert")).toHaveCount(0);
  await page.getByLabel("Пароль").fill("short");
  await page
    .getByRole("button", { name: "Зарегистрироваться", exact: true })
    .click();
  await expect(form.getByRole("alert")).toHaveText("Минимум 6 символов");

  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL("/en/login");
  await expect(
    page.getByRole("heading", { name: "Create an account" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("reader@example.test");
  await expect(page.getByLabel("Password")).toBeEmpty();
  await expect(form.getByRole("alert")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("language selection cannot interrupt a pending sign-in", async ({
  page,
  request,
}) => {
  const { email, password } = await registerReader(request);
  await page.goto("/ru/login");
  const release = await holdSignIn(page);
  try {
    await page.getByLabel("Электронная почта").fill(email);
    await page.getByLabel("Пароль").fill(password);
    await page.getByRole("button", { name: "Войти", exact: true }).click();
    await expect(page.getByRole("button", { name: "Входим…" })).toBeDisabled();
    const english = page.getByRole("link", { name: "EN", exact: true });
    await expect(english).toBeDisabled();
    await english.click({ force: true });
    await expect(page).toHaveURL("/ru/login");
  } finally {
    release();
  }
  await expect(page).toHaveURL("/ru/books");
});

test("incorrect credentials keep the reader on the localized sign-in form", async ({
  page,
}) => {
  await page.goto("/en/login");
  const email = page.getByLabel("Email");
  const password = page.getByLabel("Password");
  const address = `missing-${randomUUID()}@example.test`;
  await email.fill(address);
  await password.fill("not-the-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Incorrect email or password",
  );
  await expect(page).toHaveURL("/en/login");
  await expect(email).toHaveValue(address);
  await expect(password).toHaveValue("not-the-password");
});

test("an interrupted automatic sign-in after registration shows how to continue", async ({
  page,
}) => {
  await page.goto("/en/login");
  await page.route("**/api/bff/auth/web-session", (route) =>
    route.request().method() === "POST"
      ? route.abort("connectionreset")
      : route.continue(),
  );
  const address = `reader-${randomUUID()}@example.test`;
  await page.getByRole("button", { name: "Create an account" }).click();
  const email = page.getByLabel("Email");
  const password = page.getByLabel("Password");
  await email.fill(address);
  await password.fill(randomUUID());
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();

  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Your account is ready. Enter your password to sign in",
  );
  await expect(page).toHaveURL("/en/login");
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeEnabled();
  await expect(email).toHaveValue(address);
  await expect(password).toBeEmpty();
});

test("legacy login, search and library addresses point to their Russian counterparts", async ({
  request,
}) => {
  for (const path of ["/login", "/books", "/library"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers().location, response.url()).pathname).toBe(
      `/ru${path}`,
    );
  }
});

test("registering an email that is already taken explains the problem next to the field", async ({
  page,
  request,
}) => {
  const { email, password } = await registerReader(request);
  await page.goto("/ru/login");
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await page.getByLabel("Электронная почта").fill(email);
  await page.getByLabel("Пароль").fill(password);
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();

  await expect(page.getByLabel("Электронная почта")).toHaveAccessibleDescription(
    "Этот email уже зарегистрирован",
  );
});
