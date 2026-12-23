import type { NewUserBook, UserBook } from "@entities/user-book/model/models";
import { clientFetch } from "@shared/api/clientFetch";
import type { paths } from "@shared/api/openapi.generated";

type CreateBook = paths["/user-books"]["post"];
type CreateBookRequest = CreateBook["requestBody"]["content"]["application/json"];
type CreateBookResponse = CreateBook["responses"][201]["content"]["application/json"];

export async function addUserBook(book: NewUserBook): Promise<UserBook> {
  const res = await clientFetch("/user-books", {
    method: "POST",
    body: JSON.stringify(book satisfies CreateBookRequest),
  });

  const savedBook: CreateBookResponse = await res.json();
  return savedBook;
}
