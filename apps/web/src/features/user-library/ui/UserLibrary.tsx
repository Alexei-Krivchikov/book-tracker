"use client";

import Link from "next/link";
import { useUserBooksQuery } from "@entities/user-book/api";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { defaultLocale, localizedPath, type Locale } from "@shared/config/locale";
import { Button } from "@shared/ui/button";
import { libraryMessages } from "../model/messages";
import { LibraryBookCard } from "./LibraryBookCard";

export function UserLibrary({ locale = defaultLocale }: { locale?: Locale }) {
  const copy = libraryMessages[locale];
  const { data: books, error, isFetching, isPending, refetch } = useUserBooksQuery();

  return (
    <div className="flex flex-col gap-4">
      {(isPending || (isFetching && error)) && (
        <p role="status" className="text-sm text-muted-foreground">
          {copy.loading}
        </p>
      )}
      {error && !isFetching && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-(--paper-error)">
            {errorMessage(error, locale)}
          </p>
          <Button variant="outline" className="min-h-11" onClick={() => void refetch()}>
            {retryMessage(locale)}
          </Button>
        </div>
      )}
      {books?.length === 0 && !error && (
        <div className="rounded-xl border bg-card p-4">
          <p role="status" className="text-muted-foreground">
            {copy.empty}
          </p>
          <Link className="paper-link" href={localizedPath(locale, "books")}>
            {copy.find}
          </Link>
        </div>
      )}
      {books?.map((book) => (
        <LibraryBookCard key={book.id} book={book} locale={locale} />
      ))}
    </div>
  );
}
