import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

import { compose } from "./stack";

test("a reader keeps the session and book across a web restart, and the demo outlives the API", async ({
  page,
  baseURL,
}) => {
  const email = `reader-${randomUUID()}@example.test`;
  const password = randomUUID();
  const solaris = page.getByRole("heading", { name: "Солярис", exact: true });

  await test.step("register and sign in through the proxy", async () => {
    const registered = await page.request.post("/api/bff/auth/register", {
      headers: { origin: baseURL! },
      data: { email, password },
    });
    expect(registered.status()).toBe(201);
    await page.goto("/ru/login");
    await page.getByLabel("Электронная почта").fill(email);
    await page.getByLabel("Пароль").fill(password);
    await page.getByRole("button", { name: "Войти", exact: true }).click();
    await expect(page).toHaveURL("/ru/books");
    expect(await page.context().cookies()).toContainEqual(
      expect.objectContaining({
        name: "__Host-book-tracker-session",
        secure: true,
        httpOnly: true,
      }),
    );
  });

  await test.step("search the fixed catalog and save a book", async () => {
    await page.getByPlaceholder("Введите название книги...").fill("Солярис");
    await page.getByRole("button", { name: "Найти", exact: true }).click();
    await page
      .getByRole("button", { name: "В библиотеку", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "В библиотеке", exact: true }),
    ).toBeDisabled();
  });

  await test.step("restart web", async () => {
    compose("restart", "web");
    compose("up", "--detach", "--wait", "--no-recreate");
    await page.goto("/ru/library");
    await expect(page).toHaveURL("/ru/library");
    await expect(solaris).toBeVisible();
  });

  await test.step("sign out", async () => {
    await page.getByRole("button", { name: "Выйти", exact: true }).click();
    await expect(page).toHaveURL("/ru/login");
    await page.goto("/ru/library");
    await expect(page).toHaveURL("/ru/login?next=%2Fru%2Flibrary");
  });

  await test.step("use the demo while the API is down", async () => {
    compose("stop", "api");
    await page.goto("/ru/demo");
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Найти книгу", exact: true })
      .click();
    await page
      .getByRole("searchbox", { name: "Название или автор" })
      .fill("Дюна");
    await page
      .getByRole("button", { name: "＋ На полку", exact: true })
      .click();
    await expect(
      page
        .getByTestId("shelf-grid")
        .getByRole("heading", { name: "Дюна: Мессия" }),
    ).toBeVisible();
  });
});
