import { useQuery } from "@tanstack/react-query";
import { bookKeys } from "@entities/book/model/keys";
import { searchBooks } from "./searchBooks";

export const useSearchBooksQuery = (query: string) => {
  return useQuery({
    queryKey: bookKeys.search(query),
    queryFn: () => searchBooks(query),
    enabled: !!query,
    retry: false,
  });
};
