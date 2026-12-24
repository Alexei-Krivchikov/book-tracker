import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { DemoShelf } from "@modules/demo";
import { DemoShelfProvider, useDemoShelf } from "@modules/demo/client";

afterEach(cleanup);

test("the shelf model selects read books and restores the full shelf", () => {
  const { result } = renderHook(useDemoShelf, { wrapper: DemoShelfProvider });

  expect(result.current.filter).toBe("all");
  expect(result.current.books).toHaveLength(6);
  expect(result.current.total).toBe(18);

  act(() => result.current.selectFilter("read"));

  expect(result.current.filter).toBe("read");
  expect(result.current.books.map((book) => book.status)).toEqual(["read", "read", "read"]);
  expect(result.current.total).toBe(12);

  act(() => result.current.selectFilter("all"));

  expect(result.current.filter).toBe("all");
  expect(result.current.books).toHaveLength(6);
  expect(result.current.total).toBe(18);
});

test("choosing a filter by name updates the visible books and count", () => {
  render(
    <DemoShelfProvider>
      <DemoShelf locale="ru" />
    </DemoShelfProvider>,
  );

  const filters = within(screen.getByRole("group", { name: "Фильтр полки" }));
  expect(filters.getByRole("button", { name: "Все" }).getAttribute("aria-pressed")).toBe("true");

  const planned = filters.getByRole("button", { name: "В планах" });
  fireEvent.click(planned);

  expect(planned.getAttribute("aria-pressed")).toBe("true");
  expect(screen.queryByRole("heading", { name: "Сто лет одиночества" })).not.toBeNull();
  expect(screen.queryByRole("heading", { name: "Дюна" })).toBeNull();
  expect(screen.getByTestId("demo-footer").textContent).toBe("Показано 2 из 4 · В планах");
});
