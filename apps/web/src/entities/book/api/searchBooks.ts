import { clientFetch } from "@shared/api/clientFetch";
import type { Book } from "@entities/book/model/book";
import type { paths } from "@shared/api/openapi.generated";

type SearchResponse =
  paths["/books/search"]["get"]["responses"][200]["content"]["application/json"];

export async function searchBooks(query: string): Promise<Book[]> {
  const res = await clientFetch(`/books/search?q=${encodeURIComponent(query)}`);
  const books: SearchResponse = await res.json();
  return books;
}
