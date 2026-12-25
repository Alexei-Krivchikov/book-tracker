import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { UserLibrary } from "@features/user-library/ui/UserLibrary";
import { SearchDraftProvider } from "../model/SearchDraftProvider";
import { BookSearch } from "./BookSearch";

const book = { externalId: "catalog-solaris", title: "Солярис", authors: ["Станислав Лем"] };
const savedBook = { ...book, id: "shelf-solaris", status: "planned" };

function renderSearchAndShelf() {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  function screens(showSearch: boolean) {
    return (
      <QueryClientProvider client={client}>
        {showSearch && (
          <SearchDraftProvider>
            <BookSearch locale="en" />
          </SearchDraftProvider>
        )}
        <UserLibrary locale="en" />
      </QueryClientProvider>
    );
  }
  const { rerender } = render(screens(true));
  return (showSearch: boolean) => rerender(screens(showSearch));
}

function search(query: string) {
  fireEvent.change(screen.getByRole("textbox", { name: "Book title" }), {
    target: { value: query },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("a delayed catalog response respects a confirmed removal from the shelf", async () => {
  const delayedSearch = Promise.withResolvers<Response>();
  const delayedRemoval = Promise.withResolvers<Response>();
  let shelf = [savedBook];
  let attempts = 0;
  const fetch = vi.fn<typeof globalThis.fetch>(async (url, init) => {
    if (url === "/api/bff/user-books") return Response.json(shelf);
    if (url === "/api/bff/user-books/shelf-solaris" && init?.method === "DELETE") {
      attempts += 1;
      if (attempts === 1) return delayedRemoval.promise;
      shelf = [];
      return Response.json({ count: 1 });
    }
    if (url === "/api/bff/books/search?q=Solaris") return delayedSearch.promise;
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetch);
  renderSearchAndShelf();

  const remove = await screen.findByRole<HTMLButtonElement>("button", {
    name: /^Remove .*Солярис/,
  });
  search("Solaris");
  await waitFor(() =>
    expect(fetch.mock.calls.some(([url]) => url === "/api/bff/books/search?q=Solaris")).toBe(true),
  );
  fireEvent.click(remove);
  await waitFor(() => expect(remove.disabled).toBe(true));
  fireEvent.click(remove);
  expect(attempts).toBe(1);
  delayedRemoval.reject(new TypeError("fetch failed"));
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not reach the server. Try again",
  );
  expect(remove.disabled).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: /^Remove .*Солярис/ })).toBeNull(),
  );

  delayedSearch.resolve(Response.json([{ ...book, isAdded: true }]));
  await screen.findByRole("button", { name: "Add to library" });
  expect(
    fetch.mock.calls.filter(([url]) => url === "/api/bff/books/search?q=Solaris"),
  ).toHaveLength(1);
});

test("prevents a second add after returning to the search and retries a failed add", async () => {
  const delayedAdd = Promise.withResolvers<Response>();
  let shelf: (typeof savedBook)[] = [];
  let attempts = 0;
  const fetch = vi.fn<typeof globalThis.fetch>(async (url, init) => {
    if (url === "/api/bff/user-books" && init?.method === "POST") {
      attempts += 1;
      if (attempts === 1) return delayedAdd.promise;
      shelf = [savedBook];
      return Response.json(savedBook, { status: 201 });
    }
    if (url === "/api/bff/user-books") return Response.json(shelf);
    if (url === "/api/bff/books/search?q=Solaris") {
      return Response.json([{ ...book, isAdded: false }]);
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetch);
  const showSearch = renderSearchAndShelf();

  search("Solaris");
  fireEvent.click(await screen.findByRole("button", { name: "Add to library" }));
  await waitFor(() => expect(attempts).toBe(1));
  showSearch(false);
  showSearch(true);
  search("Solaris");
  const pending = await screen.findByRole<HTMLButtonElement>("button", { name: "Adding..." });
  expect(pending.disabled).toBe(true);
  fireEvent.click(pending);
  expect(attempts).toBe(1);

  delayedAdd.reject(new TypeError("fetch failed"));
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not reach the server. Try again",
  );
  expect(screen.queryByRole("button", { name: /^Remove / })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByRole("button", { name: "In library" });
  await screen.findByRole("button", { name: /^Remove / });
  expect(attempts).toBe(2);
});
