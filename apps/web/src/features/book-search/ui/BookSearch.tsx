"use client";

import { useState } from "react";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { defaultLocale, type Locale } from "@shared/config/locale";
import { Button } from "@shared/ui/button";
import { Input } from "@shared/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import Image from "next/image";
import { AddToLibraryButton } from "@features/book-search/ui/AddToLibraryButton";
import { useSearchBooksQuery } from "@entities/book/api/queries";

export const BookSearch = ({ locale = defaultLocale }: { locale?: Locale }) => {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  const {
    data: books = [],
    error,
    isFetching,
    isSuccess,
    refetch,
  } = useSearchBooksQuery(submittedQuery);

  const hasSubmittedQuery = submittedQuery.length > 0;
  const isSearching = hasSubmittedQuery && isFetching;
  const isFailure = hasSubmittedQuery && !isSearching && Boolean(error);
  const isSuccessful = hasSubmittedQuery && !isSearching && !error && isSuccess;
  const showEmpty = isSuccessful && books.length === 0;
  const showResults = isSuccessful && books.length > 0;

  const handleSearch = () => {
    if (!query.trim()) return;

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
    <div className="w-full flex flex-col gap-6" aria-busy={isSearching}>
      <div className="flex gap-2">
        <Input
          placeholder="Введите название книги..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <Button onClick={handleSearch} disabled={isSearching}>
          {isSearching ? "Поиск..." : "Найти"}
        </Button>
      </div>

      {isFailure && (
        <div className="flex flex-col items-start gap-2">
          <div role="alert" className="text-sm text-destructive">
            {errorMessage(error, locale)}
          </div>
          <Button variant="outline" size="sm" onClick={handleRetry}>
            {retryMessage(locale)}
          </Button>
        </div>
      )}

      {showEmpty && <div className="text-sm text-muted-foreground">Книги не найдены</div>}

      {showResults && (
        <div className="grid gap-4">
          {books.map((book) => (
            <Card key={book.externalId} className="overflow-hidden">
              <div className="flex gap-4 p-4">
                {book.cover ? (
                  <div className="relative h-36 w-24 shrink-0 overflow-hidden rounded-md border">
                    <Image
                      src={book.cover}
                      alt={book.title}
                      fill
                      className="object-cover"
                      sizes="96px"
                    />
                  </div>
                ) : (
                  <div className="h-36 w-24 rounded-md border bg-muted flex items-center justify-center text-xs text-muted-foreground">
                    Нет обложки
                  </div>
                )}

                <div className="flex flex-1 flex-col min-w-0">
                  <CardHeader className="p-0">
                    <CardTitle className="text-lg leading-tight">{book.title}</CardTitle>
                  </CardHeader>

                  <CardContent className="p-0 pt-3 flex flex-col gap-3">
                    {book.authors.length > 0 && (
                      <div className="text-sm text-muted-foreground">
                        Автор: {book.authors.join(", ")}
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
