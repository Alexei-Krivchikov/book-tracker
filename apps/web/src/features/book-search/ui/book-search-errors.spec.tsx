import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { AddToLibraryButton } from "./AddToLibraryButton";
import { BookSearch } from "./BookSearch";

vi.mock("next-auth/react", () => ({ getSession: async () => null }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const book = { externalId: "solaris", title: "Солярис", authors: [], isAdded: false };

test.each([
  {
    locale: "ru",
    status: 400,
    body: { statusCode: 400, message: "Книга уже добавлена" },
    button: "В библиотеку",
    message: "Книга уже добавлена",
  },
  {
    locale: "en",
    status: 409,
    body: { code: "BOOK_ALREADY_ADDED", title: "Do not show this title", status: 409 },
    button: "Add to library",
    message: "Book already added",
  },
] as const)(
  "shows the duplicate error next to the action in $locale",
  async ({ locale, status, body, button, message }) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(body, { status })));
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AddToLibraryButton book={book} locale={locale} />
      </QueryClientProvider>,
    );

    const action = screen.getByRole("button", { name: button });
    fireEvent.click(action);

    const error = await screen.findByRole("alert");
    expect(error.textContent).toBe(message);
    expect(error.parentElement).toBe(action.parentElement);
  },
);

test("retries the same query after losing the connection", async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockRejectedValueOnce(new TypeError("fetch failed"))
    .mockResolvedValueOnce(Response.json([book]));
  vi.stubGlobal("fetch", request);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BookSearch locale="en" />
    </QueryClientProvider>,
  );
  const input = screen.getByPlaceholderText<HTMLInputElement>("Введите название книги...");
  fireEvent.change(input, { target: { value: "Солярис" } });
  fireEvent.click(screen.getByRole("button", { name: "Найти" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not reach the server. Try again",
  );
  expect(input.value).toBe("Солярис");

  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("Солярис");
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[0][0]).toBe(request.mock.calls[1][0]);
});

test("shows a generic message and request ID for an unknown problem code", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      Response.json(
        {
          code: "UNRECOGNIZED",
          status: 503,
          title: "Do not display server text",
          requestId: "lookup-123",
        },
        { status: 503 },
      ),
    ),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BookSearch locale="en" />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByPlaceholderText("Введите название книги..."), {
    target: { value: "Солярис" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Найти" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Something went wrong. Try again (Request ID: lookup-123)",
  );
});
