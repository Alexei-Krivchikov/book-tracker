import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { Book } from "@entities/book/model/book";
import { bookKeys } from "@entities/book/model/keys";
import { NewUserBook, UserBookStatus, type UserBook } from "@entities/user-book/model/models";
import { addUserBook, deleteUserBook, updateUserBook } from "@entities/user-book/api";
import { userBookKeys } from "@entities/user-book/model/keys";
import { mutationKeys } from "@shared/model/mutationKeys";

function markInSearchResults(queryClient: QueryClient, externalId: string, isAdded: boolean) {
  queryClient.setQueriesData<Book[]>({ queryKey: bookKeys.all }, (books) =>
    books?.map((book) => (book.externalId === externalId ? { ...book, isAdded } : book)),
  );
}

export const useAddUserBookMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (book: NewUserBook) => addUserBook(book),
    mutationKey: [userBookKeys.all, mutationKeys.add],
    onSuccess: (_, { externalId }) => {
      markInSearchResults(queryClient, externalId, true);
      void queryClient.invalidateQueries({
        queryKey: userBookKeys.all,
      });
    },
  });
};

export const useUpdateUserBookMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        status?: UserBookStatus;
        rating?: number;
      };
    }) => updateUserBook(id, payload),
    mutationKey: [userBookKeys.all, mutationKeys.patch],
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userBookKeys.all }),
  });
};

export const useDeleteUserBookMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id }: Pick<UserBook, "id" | "externalId">) => deleteUserBook(id),
    mutationKey: [userBookKeys.all, mutationKeys.delete],
    onSuccess: (_, { externalId }) => {
      if (externalId) markInSearchResults(queryClient, externalId, false);
      return queryClient.invalidateQueries({ queryKey: userBookKeys.all });
    },
  });
};
