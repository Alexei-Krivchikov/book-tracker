import {
  useIsMutating,
  useMutation,
  useMutationState,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { NewUserBook, UserBookStatus, type UserBook } from "@entities/user-book/model/models";
import { userBookKeys } from "@entities/user-book/model/keys";
import { readerRequestSignal } from "@shared/api/clientFetch";
import { mutationKeys } from "@shared/model/mutationKeys";
import { addUserBook } from "./addUserBook";
import { deleteUserBook } from "./deleteUserBook";
import { updateUserBook } from "./updateUserBook";

async function updateShelf(
  queryClient: QueryClient,
  readerSignal: AbortSignal,
  update: (books: UserBook[]) => UserBook[],
) {
  await queryClient.cancelQueries({ queryKey: userBookKeys.all });
  if (readerSignal.aborted) return;
  queryClient.setQueryData<UserBook[]>(userBookKeys.all, (books) => books && update(books));
  return queryClient.invalidateQueries({ queryKey: userBookKeys.all });
}

export const useAddUserBookMutation = (
  externalId: string,
  onAdded: (externalId: string) => void,
) => {
  const queryClient = useQueryClient();
  const mutationKey = [userBookKeys.all, mutationKeys.add, externalId];
  const filters = { mutationKey, exact: true };
  const lastAttempt = useMutationState({
    filters,
    select: ({ state: { status, error } }) => ({ status, error }),
  }).at(-1);

  const mutation = useMutation({
    mutationFn: (book: NewUserBook) => addUserBook(book),
    mutationKey,
    onMutate: readerRequestSignal,
    onSuccess: (savedBook, book, readerSignal) => {
      if (!readerSignal || readerSignal.aborted) return;
      onAdded(book.externalId);
      return updateShelf(queryClient, readerSignal, (books) => [
        savedBook,
        ...books.filter(({ id }) => id !== savedBook.id),
      ]);
    },
  });

  return {
    error: lastAttempt?.error,
    isPending: lastAttempt?.status === "pending",
    mutate: (book: NewUserBook) => {
      if (!queryClient.isMutating(filters)) mutation.mutate(book);
    },
  };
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

export const useDeleteUserBookMutation = (id: string, onDeleted: (externalId: string) => void) => {
  const queryClient = useQueryClient();
  const mutationKey = [userBookKeys.all, mutationKeys.delete, id];
  const pending = useIsMutating({ mutationKey, exact: true }) > 0;

  const mutation = useMutation({
    mutationFn: ({ id }: Pick<UserBook, "id" | "externalId">) => deleteUserBook(id),
    mutationKey,
    onMutate: readerRequestSignal,
    onSuccess: (_, { id, externalId }, readerSignal) => {
      if (!readerSignal || readerSignal.aborted) return;
      if (externalId) onDeleted(externalId);
      return updateShelf(queryClient, readerSignal, (books) =>
        books.filter((book) => book.id !== id),
      );
    },
  });

  return { mutateAsync: mutation.mutateAsync, isPending: pending };
};
