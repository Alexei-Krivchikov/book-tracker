import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

for (const copy of [
  {
    locale: "ru",
    emailLabel: "Электронная почта",
    passwordLabel: "Пароль",
    signIn: "Войти",
    register: "Зарегистрироваться",
    switchMode: "Нет аккаунта? Зарегистрироваться",
    waiting: "Входим…",
    invalidEmail: "Некорректный email",
    credentialsError: "Неверный email или пароль",
  },
  {
    locale: "en",
    emailLabel: "Email",
    passwordLabel: "Password",
    signIn: "Sign in",
    register: "Create account",
    switchMode: "No account? Create account",
    waiting: "Signing in…",
    invalidEmail: "Enter a valid email address",
    credentialsError: "Incorrect email or password",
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
  test(`anonymous ${locale} library visitors sign in and open search in the same locale`, async ({
    page,
    request,
  }) => {
    const email = `reader-${randomUUID()}@example.test`;
    const password = randomUUID();
    const { apiUrl } = test.info().config.metadata;
    const account = await request.post(`${apiUrl}/auth/register`, {
      data: { email, password },
    });
    expect(account.status()).toBe(201);

    await page.goto(`/${locale}/library`);
    await expect(page).toHaveURL(`/${locale}/login`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await page.getByLabel(emailLabel).fill(email);
    await page.getByLabel(passwordLabel).fill(password);
    await page.getByRole("button", { name: signIn, exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/books`);

    await page.goto(`/${locale}/login`);
    await expect(page).toHaveURL(`/${locale}/books`);
    await page.getByRole("link", { name: "Библиотека" }).click();
    await expect(page).toHaveURL(`/${locale}/library`);
    await page.getByRole("button", { name: "Выйти" }).click();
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
        await expect(main.getByText(copy.invalidEmail)).toBeVisible();
        expect(await positions()).toEqual(initial);

        let release!: () => void;
        const delay = new Promise<void>((resolve) => {
          release = resolve;
        });
        await page.route("**/api/auth/callback/credentials", async (route) => {
          await delay;
          await route.continue();
        });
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

  await page
    .getByRole("button", { name: "Нет аккаунта? Зарегистрироваться" })
    .click();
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
