import { signIn } from "next-auth/react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { AuthForm } from "./AuthForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("next-auth/react", () => ({ getSession: async () => null, signIn: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test.each([
  {
    locale: "ru",
    body: { statusCode: 400, message: ["email must be an email"] },
    message: "Некорректный email",
  },
  {
    locale: "en",
    body: {
      code: "VALIDATION_FAILED",
      status: 400,
      errors: [{ field: "email", code: "INVALID_EMAIL" }],
    },
    message: "Enter a valid email address",
  },
] as const)(
  "places the registration error under the email field in $locale",
  async ({ locale, body, message }) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(body, { status: 400 })));
    render(<AuthForm locale={locale} />);
    fireEvent.click(screen.getByRole("button", { name: "Нет аккаунта? Зарегистрироваться" }));

    const email = screen.getByPlaceholderText<HTMLInputElement>("Почта");
    fireEvent.change(email, { target: { value: "reader@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Пароль"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться", exact: true }));

    const error = await screen.findByText(message);
    expect(email.getAttribute("aria-describedby")).toBe(error.id);
    expect(email.getAttribute("aria-invalid")).toBe("true");
    expect(email.value).toBe("reader@example.com");
  },
);

test("shows the public request ID returned through sign-in", async () => {
  const requestId = "103bd93d-78d3-44c2-9618-aabb64c13950";
  vi.mocked(signIn).mockResolvedValue({
    error: "CredentialsSignin",
    code: `auth-api:${requestId}`,
    status: 200,
    ok: false,
    url: null,
  });
  render(<AuthForm locale="en" />);
  fireEvent.change(screen.getByPlaceholderText("Почта"), {
    target: { value: "reader@example.com" },
  });
  fireEvent.change(screen.getByPlaceholderText("Пароль"), { target: { value: "password123" } });
  fireEvent.click(screen.getByRole("button", { name: "Войти", exact: true }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    `Something went wrong. Try again (Request ID: ${requestId})`,
  );
});
