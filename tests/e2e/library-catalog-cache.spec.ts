import { expect, test, type Page } from "@playwright/test";
import { registerReader, signInAsNewReader } from "./auth-fixtures";

const queries = ["Солярис", "Лем"] as const;

async function search(page: Page, query: (typeof queries)[number]) {
  await page.getByRole("textbox", { name: "Название книги" }).fill(query);
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Солярис", exact: true }),
  ).toBeVisible();
}

test("keeps both cached searches in sync with the shelf and isolates the next reader", async ({
  page,
  request,
}) => {
  await signInAsNewReader(page, request);
  const secondReader = await registerReader(request);
  const catalogQueries: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/bff/books/search") {
      catalogQueries.push(url.searchParams.get("q") ?? "");
    }
  });

  const add = page.getByRole("button", { name: "В библиотеку", exact: true });
  const added = page.getByRole("button", { name: "В библиотеке", exact: true });
  const remove = page.getByRole("button", { name: "Удалить «Солярис»" });
  const openShelf = () =>
    page.getByRole("link", { name: "Библиотека", exact: true }).click();
  const openSearch = () =>
    page.getByRole("link", { name: "Поиск", exact: true }).click();

  for (const query of queries) {
    await search(page, query);
    await expect(add).toBeEnabled();
  }
  await add.click();
  await expect(added).toBeDisabled();
  await openShelf();
  await expect(remove).toBeVisible();

  await openSearch();
  for (const query of queries) {
    await search(page, query);
    await expect(added).toBeDisabled();
  }

  await openShelf();
  await remove.click();
  await expect(
    page.getByRole("heading", { name: "Солярис", exact: true }),
  ).toHaveCount(0);
  await openSearch();
  for (const query of queries) {
    await search(page, query);
    await expect(add).toBeEnabled();
  }
  expect(catalogQueries).toEqual([...queries]);

  await add.click();
  await expect(added).toBeDisabled();
  await openShelf();
  await expect(remove).toBeVisible();
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await expect(page).toHaveURL("/ru/login");
  await page.getByLabel("Электронная почта").fill(secondReader.email);
  await page.getByLabel("Пароль").fill(secondReader.password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL("/ru/books");

  await search(page, "Солярис");
  await expect(add).toBeEnabled();
  await openShelf();
  await expect(page.getByText("Библиотека пока пустая")).toBeVisible();
  expect(catalogQueries).toEqual([...queries, "Солярис"]);
});
