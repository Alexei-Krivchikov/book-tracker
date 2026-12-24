import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { DemoStats } from "@modules/demo";
import { DemoShelfProvider, useDemoShelf } from "@modules/demo/client";
import { findBook } from "../model/sample-books";
import { favoriteBookId, monthKeys, monthlyBooks, yearSummary } from "../model/stats";
import { yearGoal } from "../model/shelf";
import { statsMessages } from "../model/stats-messages";

afterEach(cleanup);

test("stats fixtures describe a full sample reading year", () => {
  expect(monthKeys).toHaveLength(12);
  expect(monthKeys.map((key) => monthlyBooks[key])).toEqual([1, 2, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1]);
  expect(monthKeys.reduce((sum, key) => sum + monthlyBooks[key], 0)).toBe(yearSummary.booksRead);
  expect(yearGoal).toEqual({ read: 12, target: 20 });
  expect(Object.keys(statsMessages.ru.months)).toEqual(Object.keys(statsMessages.en.months));
  expect(Object.keys(statsMessages.en.months)).toEqual([...monthKeys]);
  expect(findBook(favoriteBookId)?.rating).toBe(5);
});

test("the year card preview opens and closes and resets with a new provider", () => {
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

test("the statistics screen renders the goal, best book, months and toggles the year card", () => {
  render(
    <DemoShelfProvider>
      <DemoStats locale="ru" />
    </DemoShelfProvider>,
  );

  expect(screen.getByRole("heading", { name: "Статистика чтения" })).toBeTruthy();
  expect(screen.getByText("12 из 20 книг")).toBeTruthy();
  expect(screen.getByText("Осталось до цели: 8")).toBeTruthy();
  expect(screen.getByText("Мастер и Маргарита")).toBeTruthy();
  expect(screen.getAllByTestId("month-bar")).toHaveLength(12);
  expect(screen.getByText("Янв")).toBeTruthy();
  expect(screen.getByText("Дек")).toBeTruthy();

  const toggle = screen.getByRole("button", { name: "Показать карточку года" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByTestId("year-card")).toBeNull();

  fireEvent.click(toggle);

  expect(screen.getByTestId("year-card")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Мой читательский год — 2026" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Скрыть карточку года" })).toBeTruthy();
  expect(screen.getByText("12 из 20")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Скрыть карточку года" }));
  expect(screen.queryByTestId("year-card")).toBeNull();
});
