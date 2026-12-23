import { clientFetch } from "@shared/api/clientFetch";
import type { paths } from "@shared/api/openapi.generated";

type DeleteBookResponse =
  paths["/user-books/{id}"]["delete"]["responses"][200]["content"]["application/json"];

export const deleteUserBook = async (id: string) => {
  const res = await clientFetch(`/user-books/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete book");

  const result: DeleteBookResponse = await res.json();
  return result;
};
