import type { UserBook, UserBookStatus } from "@entities/user-book/model/models";
import { clientFetch } from "@shared/api/clientFetch";
import type { paths } from "@shared/api/openapi.generated";

type UpdateBook = paths["/user-books/{id}"]["patch"];
type UpdateBookRequest = UpdateBook["requestBody"]["content"]["application/json"];
type UpdateBookResponse = UpdateBook["responses"][200]["content"]["application/json"];

type UpdateUserBookPayload = {
  status?: UserBookStatus;
  rating?: number;
};

export async function updateUserBook(
  id: string,
  payload: UpdateUserBookPayload,
): Promise<UserBook> {
  const res = await clientFetch(`/user-books/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload satisfies UpdateBookRequest),
  });

  const book: UpdateBookResponse = await res.json();
  return book;
}
