import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { UserLibrary } from "./UserLibrary";

vi.mock("next-auth/react", () => ({ getSession: async () => null }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("keeps the confirmed rating when a write fails and retries the same rating", async () => {
  const book = { id: "solaris", title: "Солярис", authors: [], status: "reading", rating: 2 };
  const updatedBook = { ...book, rating: 4 };
  let rejectWrite!: (error: Error) => void;
  const pendingWrite = new Promise<Response>((_, reject) => {
    rejectWrite = reject;
  });
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(Response.json([book]))
    .mockReturnValueOnce(pendingWrite)
    .mockResolvedValueOnce(Response.json(updatedBook))
    .mockResolvedValueOnce(Response.json([updatedBook]));
  vi.stubGlobal("fetch", fetch);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <UserLibrary />
    </QueryClientProvider>,
  );
  const rating = await screen.findByRole("group", { name: "Оценка" });
  const fourthStar = rating.querySelectorAll("button")[3];
  fireEvent.click(fourthStar);
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  rejectWrite(new TypeError("fetch failed"));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Нет связи с сервером. Попробуйте ещё раз",
  );
  expect(fourthStar.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
  await waitFor(() => expect(fourthStar.getAttribute("aria-pressed")).toBe("true"));
  expect(fetch.mock.calls[2][1]?.body).toBe(fetch.mock.calls[1][1]?.body);
});
