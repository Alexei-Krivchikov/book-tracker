import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { AuthForm } from "./AuthForm";
import { authMessages } from "../model/messages";
import { AuthDraftProvider } from "../model/AuthDraftProvider";
import { signInWithPassword } from "../api/sign-in";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("next-auth/react", () => ({ getSession: async () => null }));
vi.mock("../api/sign-in", () => ({ signInWithPassword: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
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
  {
    locale: "ru",
    body: { code: "EMAIL_ALREADY_REGISTERED", status: 409 },
    message: "Этот email уже зарегистрирован",
  },
  {
    locale: "en",
    body: { code: "EMAIL_ALREADY_REGISTERED", status: 409 },
    message: "This email is already registered",
  },
] as const)(
  "places the registration error under the email field in $locale",
  async ({ locale, body, message }) => {
    const status = "status" in body ? body.status : 400;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(body, { status })));
    const copy = authMessages[locale];
    render(<AuthForm locale={locale} />, { wrapper: AuthDraftProvider });
    fireEvent.click(screen.getByRole("button", { name: copy.switchToRegister }));

    const email = screen.getByLabelText<HTMLInputElement>(copy.email);
    fireEvent.change(email, { target: { value: "reader@example.com" } });
    fireEvent.change(screen.getByLabelText(copy.password), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: copy.register }));

    const error = await screen.findByText(message);
    expect(email.getAttribute("aria-describedby")).toBe(error.parentElement?.id);
    expect(email.getAttribute("aria-invalid")).toBe("true");
    expect(email.value).toBe("reader@example.com");
  },
);

test("shows the public request ID returned through sign-in", async () => {
  const requestId = "103bd93d-78d3-44c2-9618-aabb64c13950";
  vi.mocked(signInWithPassword).mockResolvedValue({
    code: `auth-api:${requestId}`,
    ok: false,
  });
  render(<AuthForm locale="en" />, { wrapper: AuthDraftProvider });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "reader@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    `Something went wrong. Try again (Request ID: ${requestId})`,
  );
});

test.each([
  ["ru", "Аккаунт создан. Введите пароль, чтобы войти"],
  ["en", "Your account is ready. Enter your password to sign in"],
] as const)(
  "returns to sign-in in %s if the account was created but automatic sign-in failed",
  async (locale, explanation) => {
    const copy = authMessages[locale];
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({}, { status: 201 })));
    vi.mocked(signInWithPassword).mockRejectedValue(new Error("Connection interrupted"));
    render(<AuthForm locale={locale} />, { wrapper: AuthDraftProvider });
    fireEvent.click(screen.getByRole("button", { name: copy.switchToRegister }));
    const email = screen.getByLabelText<HTMLInputElement>(copy.email);
    const password = screen.getByLabelText<HTMLInputElement>(copy.password);
    fireEvent.change(email, { target: { value: "reader@example.com" } });
    fireEvent.change(password, { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: copy.register }));

    expect((await screen.findByRole("alert")).textContent).toBe(explanation);
    expect(screen.getByRole("heading", { name: copy.loginTitle })).toBeTruthy();
    expect(email.value).toBe("reader@example.com");
    expect(password.value).toBe("");
  },
);
