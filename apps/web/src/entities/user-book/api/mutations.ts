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

function membershipAttempt<Book>(book: Book, previousError: unknown) {
  const retryAfterUnconfirmedWrite =
    previousError instanceof ApiError
      ? previousError.code === "NETWORK_ERROR" || (previousError.status ?? 0) >= 500
      : previousError instanceof TypeError || previousError instanceof SyntaxError;
  return { book, retryAfterUnconfirmedWrite, readerSignal: readerRequestSignal() };
}

type MembershipAttempt<Book> = ReturnType<typeof membershipAttempt<Book>>;
type BookToDelete = Pick<UserBook, "id" | "externalId">;

function useLatestAttempt(mutationKey: readonly unknown[]) {
  return useMutationState({
    filters: { mutationKey, exact: true },
    select: ({ state: { status, error } }) => ({ status, error }),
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
  const lastAttempt = useLatestAttempt(mutationKey);

  const mutation = useMutation({
    mutationFn: async ({
      book,
      retryAfterUnconfirmedWrite,
      readerSignal,
    }: MembershipAttempt<NewUserBook>) => {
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
    onSuccess: (savedBook, { book, readerSignal }) => {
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
      if (!queryClient.isMutating(filters))
        mutation.mutate(membershipAttempt(book, lastAttempt?.error));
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
  const lastAttempt = useLatestAttempt(mutationKey);

  const mutation = useMutation({
    mutationFn: async ({
      book,
      retryAfterUnconfirmedWrite,
      readerSignal,
    }: MembershipAttempt<BookToDelete>) => {
      readerSignal.throwIfAborted();
      try {
        await deleteUserBook(book.id);
      } catch (error) {
        if (retryAfterUnconfirmedWrite && error instanceof ApiError && error.code === "NOT_FOUND")
          return;
        throw error;
      }
    },
    mutationKey,
    onSuccess: (_, { book: { id, externalId }, readerSignal }) => {
      if (readerSignal.aborted) return;
      if (externalId) onDeleted(externalId);
      return updateShelf(queryClient, readerSignal, (books) =>
        books.filter((book) => book.id !== id),
      );
    },
  });

  return {
    error: lastAttempt?.error,
    isPending: lastAttempt?.status === "pending",
    mutateAsync: (book: BookToDelete) =>
      mutation.mutateAsync(membershipAttempt(book, lastAttempt?.error)),
  };
};
