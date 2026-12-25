import { randomUUID } from "node:crypto";
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

export async function registerReader(request: APIRequestContext) {
  const credentials = {
    email: `reader-${randomUUID()}@example.test`,
    password: randomUUID(),
  };
  const { apiUrl } = test.info().config.metadata;
  const response = await request.post(`${apiUrl}/auth/register`, {
    data: credentials,
  });
  expect(response.status(), "test reader registration").toBe(201);
  return credentials;
}

export async function signInAsNewReader(
  page: Page,
  request: APIRequestContext,
) {
  const { email, password } = await registerReader(request);
  await page.goto("/ru/login");
  await page.getByLabel("Электронная почта").fill(email);
  await page.getByLabel("Пароль").fill(password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL("/ru/books");
  return { email, password };
}
