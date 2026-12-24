import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { DemoShelfProvider, useDemoShelf } from "@modules/demo/client";
import { bookMessages } from "@modules/demo/copy";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("adding Dune Messiah puts it first on an unfiltered shelf and updates counts and metrics", () => {
  const { result } = renderHook(useDemoShelf, { wrapper: DemoShelfProvider });

  act(() => result.current.addBook("messiah"));

  expect(result.current.screen).toBe("shelf");
  expect(result.current.filter).toBe("all");
  expect(result.current.books).toHaveLength(7);
  expect(result.current.books[0].id).toBe("messiah");
  expect(result.current.books[0].title).toEqual({
    ru: "Дюна: Мессия",
    en: "Dune Messiah",
  });
  expect(result.current.total).toBe(19);
  expect(result.current.metrics).toContainEqual(["onShelf", 19]);
  expect(result.current.goal).toEqual({ read: 12, target: 20 });
  expect(result.current.pendingAddAnimation).toBeGreaterThan(0);

  act(() => result.current.consumeAddAnimation());
  expect(result.current.pendingAddAnimation).toBe(0);

  act(() => result.current.selectFilter("planned"));
  expect(result.current.books).toHaveLength(3);
  expect(result.current.total).toBe(5);

  act(() => result.current.addBook("messiah"));
  expect(result.current.books).toHaveLength(3);
  expect(result.current.total).toBe(5);
});

test("search debounces typing, simulates a 300 ms response and clears on request", () => {
  vi.useFakeTimers();
  const { result } = renderHook(useDemoShelf, { wrapper: DemoShelfProvider });

  act(() => result.current.initializeSearch("ru"));
  expect(result.current.query).toBe("Дюна");
  expect(result.current.searchStatus).toBe("ready");
  expect(result.current.searched).toBe(false);
  expect(result.current.results.map((book) => book.id)).toEqual(["dune", "messiah"]);

  act(() => result.current.queryChanged("Мастер"));
  expect(result.current.query).toBe("Мастер");
  expect(result.current.searchStatus).toBe("idle");
  expect(result.current.results.map((book) => book.id)).toEqual(["dune", "messiah"]);

  act(() => vi.advanceTimersByTime(399));
  expect(result.current.searchStatus).toBe("idle");

  act(() => vi.advanceTimersByTime(1));
  expect(result.current.searchStatus).toBe("loading");

  act(() => vi.advanceTimersByTime(299));
  expect(result.current.searchStatus).toBe("loading");

  act(() => vi.advanceTimersByTime(1));
  expect(result.current.searchStatus).toBe("ready");
  expect(result.current.searched).toBe(true);
  expect(result.current.results.map((book) => book.id)).toEqual(["master"]);
  expect(result.current.searchCompletedNonce).toBe(1);
});

test("submit searches immediately and a new input cancels the stale response", () => {
  vi.useFakeTimers();
  const { result } = renderHook(useDemoShelf, { wrapper: DemoShelfProvider });
  act(() => result.current.initializeSearch("ru"));

  act(() => result.current.queryChanged("Дюна"));
  act(() => vi.advanceTimersByTime(400));
  expect(result.current.searchStatus).toBe("loading");

  act(() => vi.advanceTimersByTime(100));
  act(() => result.current.queryChanged("Мастер"));
  expect(result.current.searchStatus).toBe("idle");
  act(() => vi.advanceTimersByTime(200));
  expect(result.current.searchStatus).toBe("idle");
  act(() => vi.advanceTimersByTime(200));
  expect(result.current.searchStatus).toBe("loading");
  act(() => vi.advanceTimersByTime(300));
  expect(result.current.results.map((book) => book.id)).toEqual(["master"]);

  act(() => result.current.queryChanged("Пикник"));
  act(() => vi.advanceTimersByTime(100));
  act(() => result.current.submitSearch(result.current.query));
  expect(result.current.searchStatus).toBe("loading");
  act(() => vi.advanceTimersByTime(300));
  expect(result.current.results.map((book) => book.id)).toEqual(["picnic"]);

  act(() => result.current.queryChanged("Дюна"));
  act(() => vi.advanceTimersByTime(400));
  expect(result.current.searchStatus).toBe("loading");
  act(() => result.current.clearSearch());
  expect(result.current.query).toBe("");
  expect(result.current.searched).toBe(false);
  expect(result.current.results).toEqual([]);
  expect(result.current.searchStatus).toBe("idle");
  act(() => vi.advanceTimersByTime(1000));
  expect(result.current.results).toEqual([]);
  expect(result.current.searchStatus).toBe("idle");
});

test("the English search starts with Dune and finds the same catalog books", () => {
  const { result } = renderHook(useDemoShelf, { wrapper: DemoShelfProvider });

  act(() => result.current.initializeSearch("en"));
  expect(result.current.query).toBe("Dune");
  expect(result.current.results.map((book) => book.id)).toEqual(["dune", "messiah"]);
  expect(bookMessages.en.statuses.planned).toBe("Want to read");
});
