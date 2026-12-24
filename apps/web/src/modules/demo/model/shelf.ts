import type { SampleBook } from "./sample-books";
import { sampleBooks } from "./sample-books";

export const shelfFilters = ["all", "reading", "read", "planned"] as const;
export type ShelfFilter = (typeof shelfFilters)[number];

export const yearGoal = { read: 12, target: 20 } as const;

const sampleTotals = { all: 18, reading: 2, read: 12, planned: 4 };

function countAdded(addedBooks: readonly SampleBook[]) {
  return {
    all: addedBooks.length,
    reading: addedBooks.filter((book) => book.status === "reading").length,
    read: addedBooks.filter((book) => book.status === "read").length,
    planned: addedBooks.filter((book) => book.status === "planned").length,
  };
}

export function getShelf(filter: ShelfFilter, addedBooks: readonly SampleBook[] = []) {
  const allBooks = [...addedBooks, ...sampleBooks];
  const added = countAdded(addedBooks);

  return {
    books: filter === "all" ? allBooks : allBooks.filter((book) => book.status === filter),
    total: sampleTotals[filter] + added[filter],
  };
}

export function getShelfMetrics(addedBooks: readonly SampleBook[] = []) {
  const added = countAdded(addedBooks);

  return [
    ["onShelf", sampleTotals.all + added.all],
    ["readThisYear", sampleTotals.read + added.read],
    ["pagesRead", 3480],
    ["averageRating", 4.3],
  ] as const;
}
