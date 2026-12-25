import {
  useMutation,
  useMutationState,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { NewUserBook, UserBookStatus, type UserBook } from "@entities/user-book/model/models";
import { userBookKeys } from "@entities/user-book/model/keys";
import { ApiError } from "@shared/api/api-error";
import { readerRequestSignal } from "@shared/api/clientFetch";
import { mutationKeys } from "@shared/model/mutationKeys";
import { addUserBook } from "./addUserBook";
import { deleteUserBook } from "./deleteUserBook";
import { getUserBooks } from "./getUserBooks";
import { updateUserBook } from "./updateUserBook";

type WriteAttempt<Action> = {
  action: Action;
  retryAfterUnconfirmedWrite: boolean;
  readerSignal: AbortSignal;
};

type ShelfAction =
  { kind: "update"; payload: { status?: UserBookStatus; rating?: number } } | { kind: "delete" };

function wasUnconfirmed(error: unknown) {
  return error instanceof ApiError
    ? error.code === "NETWORK_ERROR" || (error.status ?? 0) >= 500
    : error instanceof TypeError || error instanceof SyntaxError;
}

function useLatestAttempt<Action>(mutationKey: readonly unknown[]) {
  return useMutationState({
    filters: { mutationKey, exact: true },
    select: ({ state: { status, error, variables } }) => ({
      status,
      error,
      attempt: variables as WriteAttempt<Action> | undefined,
    }),
  }).at(-1);
}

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
  const lastAttempt = useLatestAttempt<NewUserBook>(mutationKey);

  const mutation = useMutation({
    mutationFn: async ({
      action: book,
      retryAfterUnconfirmedWrite,
      readerSignal,
    }: WriteAttempt<NewUserBook>) => {
      readerSignal.throwIfAborted();
      try {
        return await addUserBook(book);
      } catch (error) {
        if (
          retryAfterUnconfirmedWrite &&
          error instanceof ApiError &&
          error.code === "BOOK_ALREADY_ADDED"
        ) {
          readerSignal.throwIfAborted();
          const books = await getUserBooks();
          const savedBook = books.find(({ externalId }) => externalId === book.externalId);
          if (savedBook) return savedBook;
        }
        throw error;
      }
    },
    mutationKey,
    onSuccess: (savedBook, { action: book, readerSignal }) => {
      if (readerSignal.aborted) return;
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
      if (queryClient.isMutating(filters)) return;
      mutation.mutate({
        action: book,
        readerSignal: readerRequestSignal(),
        retryAfterUnconfirmedWrite:
          lastAttempt?.status === "error" &&
          (wasUnconfirmed(lastAttempt.error) ||
            Boolean(lastAttempt.attempt?.retryAfterUnconfirmedWrite)),
      });
    },
  };
};

export const useShelfBookMutation = (
  { id, externalId }: Pick<UserBook, "id" | "externalId">,
  onDeleted: (externalId: string) => void,
) => {
  const queryClient = useQueryClient();
  const mutationKey = [userBookKeys.all, id];
  const lastAttempt = useLatestAttempt<ShelfAction>(mutationKey);

  const mutation = useMutation({
    mutationFn: async ({
      action,
      retryAfterUnconfirmedWrite,
      readerSignal,
    }: WriteAttempt<ShelfAction>) => {
      readerSignal.throwIfAborted();
      if (action.kind === "update") {
        await updateUserBook(id, action.payload);
        return;
      }
      try {
        await deleteUserBook(id);
      } catch (error) {
        if (retryAfterUnconfirmedWrite && error instanceof ApiError && error.code === "NOT_FOUND")
          return;
        throw error;
      }
    },
    mutationKey,
    onSuccess: (_, { action, readerSignal }) => {
      if (readerSignal.aborted) return;
      if (action.kind === "update")
        return queryClient.invalidateQueries({ queryKey: userBookKeys.all });
      if (externalId) onDeleted(externalId);
      return updateShelf(queryClient, readerSignal, (books) =>
        books.filter((book) => book.id !== id),
      );
    },
  });

  function mutate(action: ShelfAction) {
    if (queryClient.isMutating({ mutationKey, exact: true })) return;
    mutation.mutate({
      action,
      readerSignal: readerRequestSignal(),
      retryAfterUnconfirmedWrite:
        action.kind === "delete" &&
        lastAttempt?.status === "error" &&
        lastAttempt.attempt?.action.kind === "delete" &&
        (wasUnconfirmed(lastAttempt.error) || lastAttempt.attempt.retryAfterUnconfirmedWrite),
    });
  }

  return {
    error: lastAttempt?.error,
    isPending: lastAttempt?.status === "pending",
    mutate,
    retry: () => {
      if (lastAttempt?.status === "error" && lastAttempt.attempt)
        mutate(lastAttempt.attempt.action);
    },
  };
};
