"use client";

import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { defaultLocale, otherLocale, type Locale } from "@shared/config/locale";
import { Button } from "@shared/ui/button";
import { Input } from "@shared/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import { StableText } from "@shared/ui/stable-text/StableText";
import Image from "next/image";
import { AddToLibraryButton } from "@features/book-search/ui/AddToLibraryButton";
import { useSearchDraft } from "../model/SearchDraftProvider";
import { bookSearchMessages } from "../model/messages";

export const BookSearch = ({ locale = defaultLocale }: { locale?: Locale }) => {
  const { query, setQuery, submittedQuery, setSubmittedQuery, search } = useSearchDraft();
  const copy = bookSearchMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = bookSearchMessages[alternateLocale];

  const { data: books = [], error, isFetching, isSuccess, refetch } = search;

  const hasSubmittedQuery = submittedQuery.length > 0;
  const isSearching = hasSubmittedQuery && isFetching;
  const isFailure = hasSubmittedQuery && !isSearching && Boolean(error);
  const isSuccessful = hasSubmittedQuery && !isSearching && !error && isSuccess;
  const showEmpty = isSuccessful && books.length === 0;
  const showResults = isSuccessful && books.length > 0;

  const handleSearch = () => {
    if (!query.trim() || isSearching) return;

    if (query === submittedQuery) {
      if (!isFetching) void refetch();
      return;
    }

    setSubmittedQuery(query);
  };

  const handleRetry = () => {
    if (!submittedQuery || isFetching) return;
    void refetch();
  };

  return (
    <div className="flex w-full flex-col gap-5">
      <form
        className="flex items-start gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          handleSearch();
        }}
      >
        <Input
          className="min-h-11 min-w-0 bg-card text-base"
          aria-label={copy.field}
          placeholder={copy.placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <Button type="submit" className="min-h-11 min-w-28" disabled={isSearching}>
          {isSearching ? copy.searching : copy.find}
        </Button>
      </form>

      <span className="sr-only" role="status">
        {isSearching && copy.searching}
      </span>

      {isFailure && (
        <div className="flex flex-col items-start gap-2">
          <div role="alert" className="text-sm text-(--paper-error)">
            <StableText
              text={errorMessage(error, locale)}
              alternatives={[errorMessage(error, alternateLocale)]}
            />
          </div>
          <Button variant="outline" className="min-h-11" onClick={handleRetry}>
            <StableText
              text={retryMessage(locale)}
              alternatives={[retryMessage(alternateLocale)]}
            />
          </Button>
        </div>
      )}

      {showEmpty && (
        <p role="status" className="text-sm text-muted-foreground">
          <StableText text={copy.empty} alternatives={[alternate.empty]} />
        </p>
      )}

      {showResults && (
        <div className="grid gap-4">
          {books.map((book) => (
            <Card key={book.externalId} className="overflow-hidden">
              <div className="flex gap-4 p-4">
                {book.cover ? (
                  <div className="relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-md border sm:w-24">
                    <Image
                      src={book.cover}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="(min-width: 640px) 96px, 56px"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[2/3] w-14 shrink-0 items-center justify-center rounded-md border bg-muted px-1 text-center text-xs text-muted-foreground sm:w-24">
                    {copy.noCover}
                  </div>
                )}

                <div className="flex flex-1 flex-col min-w-0">
                  <CardHeader className="p-0">
                    <CardTitle className="break-words font-(family-name:--paper-display) text-lg leading-tight">
                      {book.title}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="p-0 pt-3 flex flex-col gap-3">
                    {book.authors.length > 0 && (
                      <div className="text-sm text-muted-foreground">
                        <StableText
                          text={`${copy.author}: ${book.authors.join(", ")}`}
                          alternatives={[`${alternate.author}: ${book.authors.join(", ")}`]}
                        />
                      </div>
                    )}

                    {book.description && (
                      <div className="text-sm text-muted-foreground line-clamp-4">
                        {book.description}
                      </div>
                    )}

                    <AddToLibraryButton book={book} locale={locale} />
                  </CardContent>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
