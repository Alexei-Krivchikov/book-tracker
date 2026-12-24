"use client";

import Link from "next/link";
import { useUserBooksQuery } from "@entities/user-book/api";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { defaultLocale, localizedPath, otherLocale, type Locale } from "@shared/config/locale";
import { Button } from "@shared/ui/button";
import { StableText } from "@shared/ui/stable-text/StableText";
import { libraryMessages } from "../model/messages";
import { LibraryBookCard } from "./LibraryBookCard";

export function UserLibrary({ locale = defaultLocale }: { locale?: Locale }) {
  const copy = libraryMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = libraryMessages[alternateLocale];
  const { data: books, error, isFetching, isPending, refetch } = useUserBooksQuery();

  return (
    <div className="flex flex-col gap-4">
      {(isPending || (isFetching && error)) && (
        <p role="status" className="text-sm text-muted-foreground">
          <StableText text={copy.loading} alternatives={[alternate.loading]} />
        </p>
      )}
      {error && !isFetching && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-(--paper-error)">
            <StableText
              text={errorMessage(error, locale)}
              alternatives={[errorMessage(error, alternateLocale)]}
            />
          </p>
          <Button variant="outline" className="min-h-11" onClick={() => void refetch()}>
            <StableText
              text={retryMessage(locale)}
              alternatives={[retryMessage(alternateLocale)]}
            />
          </Button>
        </div>
      )}
      {books?.length === 0 && !error && (
        <div className="rounded-xl border bg-card p-4">
          <p role="status" className="text-muted-foreground">
            <StableText text={copy.empty} alternatives={[alternate.empty]} />
          </p>
          <Link className="paper-link" href={localizedPath(locale, "books")}>
            <StableText text={copy.find} alternatives={[alternate.find]} />
          </Link>
        </div>
      )}
      {books?.map((book) => (
        <LibraryBookCard key={book.id} book={book} locale={locale} />
      ))}
    </div>
  );
}
