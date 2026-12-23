import { sampleBooks } from "@entities/demo-book/model/sample-books";

export const shelfFilters = ["all", "reading", "read", "planned"] as const;
export type ShelfFilter = (typeof shelfFilters)[number];

const sampleTotals = { all: 18, reading: 2, read: 12, planned: 4 };

export const shelfMetrics = [
  ["onShelf", sampleTotals.all],
  ["readThisYear", sampleTotals.read],
  ["pagesRead", 3480],
  ["averageRating", 4.3],
] as const;

export function getShelf(filter: ShelfFilter) {
  return {
    books: filter === "all" ? sampleBooks : sampleBooks.filter((book) => book.status === filter),
    total: sampleTotals[filter],
  };
}
