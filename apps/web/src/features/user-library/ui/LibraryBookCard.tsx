"use client";

import { Star, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useDeleteUserBookMutation, useUpdateUserBookMutation } from "@entities/user-book/api";
import { UserBookStatus, type UserBook } from "@entities/user-book/model/models";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { otherLocale, type Locale } from "@shared/config/locale";
import { BookCard } from "@shared/ui/book-card/BookCard";
import { BookCover } from "@shared/ui/book-cover/BookCover";
import { Button } from "@shared/ui/button";
import { StableText } from "@shared/ui/stable-text/StableText";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@shared/ui/select";
import { libraryMessages } from "../model/messages";
import styles from "./LibraryBookCard.module.scss";

type BookAction = () => Promise<unknown>;

export function LibraryBookCard({ book, locale }: { book: UserBook; locale: Locale }) {
  const copy = libraryMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = libraryMessages[alternateLocale];
  const updateBook = useUpdateUserBookMutation();
  const deleteBook = useDeleteUserBookMutation();
  const [failure, setFailure] = useState<{ error: unknown; action: BookAction }>();
  const inFlight = useRef(false);
  const pending = updateBook.isPending || deleteBook.isPending;

  async function run(action: BookAction) {
    if (inFlight.current) return;
    inFlight.current = true;
    setFailure(undefined);
    try {
      await action();
    } catch (error) {
      setFailure({ error, action });
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <BookCard
      testId="library-book-card"
      bookId={book.id}
      cover={
        <BookCover
          cover={book.cover}
          placeholder={copy.noCover}
          placeholderAlternate={alternate.noCover}
          sizes="(min-width: 640px) 260px, 92px"
        />
      }
      footer={
        <>
          <div className={styles.meta}>
            <div className={styles.field}>
              <span className={styles.label}>{copy.status}</span>
              <Select
                value={book.status}
                disabled={pending}
                onValueChange={(value) =>
                  void run(() =>
                    updateBook.mutateAsync({
                      id: book.id,
                      payload: { status: value as UserBookStatus },
                    }),
                  )
                }
              >
                <SelectTrigger aria-label={copy.status} className="min-h-11">
                  <SelectValue>
                    <StableText
                      text={copy.statuses[book.status]}
                      alternatives={[alternate.statuses[book.status]]}
                    />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent position="popper" align="start">
                  {Object.values(UserBookStatus).map((status) => (
                    <SelectItem key={status} value={status} className="min-h-11">
                      {copy.statuses[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className={styles.field}>
              <span className={styles.label}>{copy.rating}</span>
              <div className={styles.stars} role="group" aria-label={copy.rating}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <Button
                    key={value}
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    disabled={pending}
                    aria-label={copy.rate(value)}
                    aria-pressed={book.rating === value}
                    onClick={() =>
                      void run(() =>
                        updateBook.mutateAsync({ id: book.id, payload: { rating: value } }),
                      )
                    }
                  >
                    <Star
                      className={
                        value <= (book.rating ?? 0)
                          ? "fill-(--paper-gold) text-(--paper-gold)"
                          : "text-muted-foreground"
                      }
                      aria-hidden="true"
                    />
                  </Button>
                ))}
              </div>
            </div>
          </div>
          {pending && (
            <p role="status" className={styles.saving}>
              <StableText text={copy.saving} alternatives={[alternate.saving]} />
            </p>
          )}
          {failure && (
            <div className={styles.errorRow}>
              <p role="alert" className={styles.errorText}>
                <StableText
                  text={errorMessage(failure.error, locale)}
                  alternatives={[errorMessage(failure.error, alternateLocale)]}
                />
              </p>
              <button
                type="button"
                className="paper-button"
                onClick={() => void run(failure.action)}
              >
                <StableText
                  text={retryMessage(locale)}
                  alternatives={[retryMessage(alternateLocale)]}
                />
              </button>
            </div>
          )}
        </>
      }
    >
      <div className={styles.head}>
        <div className={styles.titles}>
          <h2 className={styles.title}>{book.title}</h2>
          {book.authors.length > 0 && <p className={styles.author}>{book.authors.join(", ")}</p>}
          {book.description && <p className={styles.description}>{book.description}</p>}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 text-muted-foreground hover:text-destructive"
          aria-label={copy.remove(book.title)}
          disabled={pending}
          onClick={() => void run(() => deleteBook.mutateAsync(book.id))}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </BookCard>
  );
}
