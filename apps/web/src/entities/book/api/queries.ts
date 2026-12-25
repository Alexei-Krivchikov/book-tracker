import { useQuery } from "@tanstack/react-query";
import { bookKeys } from "@entities/book/model/keys";
import { commitSearchResults, searchWithMembership } from "./search-membership";

export const useSearchBooksQuery = (query: string) => {
  return useQuery({
    queryKey: bookKeys.search(query),
    queryFn: ({ client }) => searchWithMembership(client, query),
    structuralSharing: commitSearchResults,
    enabled: !!query,
    retry: false,
  });
};
