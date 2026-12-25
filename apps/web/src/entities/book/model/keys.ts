export const bookKeys = {
  all: ["books"] as const,
  search: (query: string) => ["books", query] as const,
};
