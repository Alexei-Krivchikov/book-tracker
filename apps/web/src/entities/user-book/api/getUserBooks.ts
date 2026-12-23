import { clientFetch } from "@shared/api/clientFetch";
import type { UserBook } from "@entities/user-book/model/models";
import type { paths } from "@shared/api/openapi.generated";

type LibraryResponse = paths["/user-books"]["get"]["responses"][200]["content"]["application/json"];

export async function getUserBooks(): Promise<UserBook[]> {
  const res = await clientFetch("/user-books", {
    method: "GET",
  });

  const books: LibraryResponse = await res.json();
  return books;
}
