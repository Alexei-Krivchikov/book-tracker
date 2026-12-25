import { replaceEqualDeep, type QueryClient } from "@tanstack/react-query";
import type { Book } from "@entities/book/model/book";
import { bookKeys } from "@entities/book/model/keys";
import { readerRequestSignal } from "@shared/api/clientFetch";
import { searchBooks } from "./searchBooks";

const pendingSearches = new WeakMap<QueryClient, Set<Map<string, boolean>>>();
const applyMembershipOnCommit = new WeakMap<object, () => Book[]>();

export async function searchWithMembership(client: QueryClient, query: string) {
  const signal = readerRequestSignal();
  const pending = pendingSearches.get(client) ?? new Set<Map<string, boolean>>();
  pendingSearches.set(client, pending);
  const changes = new Map<string, boolean>();
  pending.add(changes);

  const finish = () => {
    pending.delete(changes);
    signal.removeEventListener("abort", finish);
  };
  signal.addEventListener("abort", finish, { once: true });

  try {
    const books = await searchBooks(query);
    signal.throwIfAborted();
    // Keep tracking changes until TanStack Query commits the response to the cache.
    applyMembershipOnCommit.set(books, () => {
      applyMembershipOnCommit.delete(books);
      finish();
      return books.map((book) => {
        const isAdded = changes.get(book.externalId);
        return isAdded === undefined || isAdded === book.isAdded ? book : { ...book, isAdded };
      });
    });
    return books;
  } catch (error) {
    finish();
    throw error;
  }
}

export function commitSearchResults(previous: unknown, incoming: unknown) {
  const current = Array.isArray(incoming)
    ? (applyMembershipOnCommit.get(incoming)?.() ?? incoming)
    : incoming;
  return replaceEqualDeep(previous, current);
}

export function updateSearchMembership(client: QueryClient, externalId: string, isAdded: boolean) {
  for (const changes of pendingSearches.get(client) ?? []) {
    changes.set(externalId, isAdded);
  }

  client.setQueriesData<Book[]>({ queryKey: bookKeys.all }, (books) =>
    books?.some((book) => book.externalId === externalId && book.isAdded !== isAdded)
      ? books.map((book) => (book.externalId === externalId ? { ...book, isAdded } : book))
      : undefined,
  );
}
