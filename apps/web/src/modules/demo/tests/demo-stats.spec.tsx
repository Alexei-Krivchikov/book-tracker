import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { DemoStats } from "@modules/demo";
import { DemoShelfProvider, useDemoShelf } from "@modules/demo/client";
import { findBook } from "../model/sample-books";
import { yearGoal } from "../model/shelf";
import {
  favoriteBookId,
  genreCounts,
  genreKeys,
  monthKeys,
  monthlyBooks,
  yearSummary,
} from "../model/stats";
import { statsMessages } from "../model/stats-messages";

afterEach(cleanup);

test("stats fixtures describe a full sample reading year", () => {
  expect(monthKeys).toHaveLength(12);
  expect(monthKeys.map((key) => monthlyBooks[key])).toEqual([1, 2, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1]);
  expect(monthKeys.reduce((sum, key) => sum + monthlyBooks[key], 0)).toBe(yearSummary.booksRead);
  expect(yearGoal).toEqual({ read: 12, target: 20 });
  expect(Object.keys(statsMessages.ru.months)).toEqual(Object.keys(statsMessages.en.months));
  expect(Object.keys(statsMessages.en.months)).toEqual([...monthKeys]);
  expect(Object.keys(statsMessages.en.genres)).toEqual(Object.keys(statsMessages.ru.genres));
  expect(Object.keys(statsMessages.en.genres)).toEqual([...genreKeys]);
  expect(genreCounts.scifi).toBe(5);
  expect(findBook(favoriteBookId)?.rating).toBe(5);
});

test("the year preview opens and closes and resets with a new provider", () => {
  const { result, unmount } = renderHook(useDemoShelf, { wrapper: DemoShelfProvider });

  act(() => result.current.showScreen("stats"));
  expect(result.current.screen).toBe("stats");
  expect(result.current.previewOpen).toBe(false);

  act(() => result.current.togglePreview());
  expect(result.current.previewOpen).toBe(true);

  act(() => result.current.togglePreview());
  expect(result.current.previewOpen).toBe(false);

  act(() => result.current.togglePreview());
  unmount();

  const next = renderHook(useDemoShelf, { wrapper: DemoShelfProvider });
  expect(next.result.current.previewOpen).toBe(false);
  expect(next.result.current.screen).toBe("shelf");
});

test("the statistics screen renders the prototype cards and toggles the year preview", () => {
  render(
    <DemoShelfProvider>
      <DemoStats locale="ru" />
    </DemoShelfProvider>,
  );

  expect(screen.getByRole("heading", { name: "Мой 2026 год в книгах" })).toBeTruthy();
  expect(screen.getByText("Цель года · 60%")).toBeTruthy();
  expect(screen.getByText("12 из 20 книг")).toBeTruthy();
  expect(screen.getByText("Осталось 8 книг · 22 дня до конца года")).toBeTruthy();
  expect(screen.getAllByText("Мастер и Маргарита").length).toBeGreaterThan(0);
  const bars = screen.getAllByTestId("month-bar");
  expect(bars).toHaveLength(12);
  expect(bars[0].textContent).toContain("Янв");
  expect(bars[11].textContent).toContain("Дек");
  expect(screen.getByText("Фантастика")).toBeTruthy();
  expect(screen.getAllByTestId("stats-track-fill")).toHaveLength(5);

  const toggle = screen.getByRole("button", { name: "Показать карточку года" });
  expect(screen.queryByTestId("year-card")).toBeNull();

  fireEvent.click(toggle);

  expect(screen.getByTestId("year-card")).toBeTruthy();
  expect(screen.getByText("BOOK TRACKER")).toBeTruthy();
  expect(screen.getByText("Средняя оценка 4,3 · Фантастика")).toBeTruthy();
  expect(screen.getByText("Только превью")).toBeTruthy();
  expect(screen.getByRole("button", { name: "К статистике" })).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "К статистике" }));
  expect(screen.queryByTestId("year-card")).toBeNull();
  expect(screen.getByText("Цель года · 60%")).toBeTruthy();
});
