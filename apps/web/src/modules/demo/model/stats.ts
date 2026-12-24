export const monthKeys = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
] as const;

export type MonthKey = (typeof monthKeys)[number];

export const monthlyBooks: Record<MonthKey, number> = {
  jan: 1,
  feb: 2,
  mar: 0,
  apr: 1,
  may: 2,
  jun: 1,
  jul: 0,
  aug: 1,
  sep: 2,
  oct: 1,
  nov: 0,
  dec: 1,
};

export const favoriteBookId = "master";

export const yearSummary = {
  booksRead: 12,
  pagesRead: 3480,
  averageRating: 4.3,
} as const;

export const genreKeys = ["scifi", "classics", "nonfiction", "mystery"] as const;
export type GenreKey = (typeof genreKeys)[number];

export const genreCounts: Record<GenreKey, number> = {
  scifi: 5,
  classics: 3,
  nonfiction: 2,
  mystery: 2,
};
