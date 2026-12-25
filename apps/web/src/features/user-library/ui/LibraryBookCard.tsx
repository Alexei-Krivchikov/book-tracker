"use client";

import { Star, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { updateSearchMembership } from "@entities/book/api";
import { useDeleteUserBookMutation, useUpdateUserBookMutation } from "@entities/user-book/api";
import { UserBookStatus, type UserBook } from "@entities/user-book/model/models";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { otherLocale, type Locale } from "@shared/config/locale";
import { BookCover } from "@shared/ui/book-cover/BookCover";
import { Button } from "@shared/ui/button";
import { StableText } from "@shared/ui/stable-text/StableText";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@shared/ui/select";
import { libraryMessages } from "../model/messages";
import styles from "./LibraryBookCard.module.scss";

const statusClasses = {
  [UserBookStatus.PLANNED]: styles.planned,
  [UserBookStatus.READING]: styles.reading,
  [UserBookStatus.COMPLETED]: styles.completed,
  [UserBookStatus.DROPPED]: styles.dropped,
};

type BookAction = () => Promise<unknown>;

export function LibraryBookCard({ book, locale }: { book: UserBook; locale: Locale }) {
  const copy = libraryMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = libraryMessages[alternateLocale];
  const queryClient = useQueryClient();
  const updateBook = useUpdateUserBookMutation();
  const deleteBook = useDeleteUserBookMutation(book.id, (externalId) =>
    updateSearchMembership(queryClient, externalId, false),
  );
  const [failure, setFailure] = useState<{ error: unknown; action: BookAction }>();
  const [dismissedDeleteError, setDismissedDeleteError] = useState<unknown>();
  const inFlight = useRef(false);
  const pending = updateBook.isPending || deleteBook.isPending;
  const remove = () => deleteBook.mutateAsync(book);
  const visibleFailure =
    failure ??
    (deleteBook.error && deleteBook.error !== dismissedDeleteError
      ? { error: deleteBook.error, action: remove }
      : undefined);

  async function run(action: BookAction) {
    if (inFlight.current || pending) return;
    inFlight.current = true;
    setFailure(undefined);
    setDismissedDeleteError(deleteBook.error);
    try {
      await action();
    } catch (error) {
      setFailure({ error, action });
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <article
      className={styles.card}
      data-slot="card"
      data-testid="library-book-card"
      data-book-id={book.id}
    >
      <div className={styles.cover}>
        <BookCover
          cover={book.cover}
          title={book.title}
          authors={book.authors}
          sizes="(min-width: 801px) 270px, 150px"
        />
      </div>
      <div className={styles.text}>
        <h2 className={styles.title}>{book.title}</h2>
        {book.authors.length > 0 && <p className={styles.author}>{book.authors.join(", ")}</p>}
        {book.description && <p className={styles.description}>{book.description}</p>}
      </div>
      <div className={styles.controls}>
        <div className={styles.row}>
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
            <SelectTrigger
              aria-label={copy.status}
              className={`${styles.status} ${statusClasses[book.status]}`}
            >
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
          <Button
            variant="ghost"
            size="icon"
            className="size-11 shrink-0 text-muted-foreground hover:text-destructive"
            aria-label={copy.remove(book.title)}
            disabled={pending}
            onClick={() => void run(remove)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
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
                void run(() => updateBook.mutateAsync({ id: book.id, payload: { rating: value } }))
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
        {pending && (
          <p role="status" className={styles.saving}>
            <StableText text={copy.saving} alternatives={[alternate.saving]} />
          </p>
        )}
        {visibleFailure && (
          <div className={styles.errorRow}>
            <p role="alert" className={styles.errorText}>
              <StableText
                text={errorMessage(visibleFailure.error, locale)}
                alternatives={[errorMessage(visibleFailure.error, alternateLocale)]}
              />
            </p>
            <button
              type="button"
              className="paper-button"
              onClick={() => void run(visibleFailure.action)}
            >
              <StableText
                text={retryMessage(locale)}
                alternatives={[retryMessage(alternateLocale)]}
              />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
