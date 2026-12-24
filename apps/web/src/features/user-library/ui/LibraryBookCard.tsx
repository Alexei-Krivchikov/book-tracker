"use client";

import Image from "next/image";
import { Star, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useDeleteUserBookMutation, useUpdateUserBookMutation } from "@entities/user-book/api";
import { UserBookStatus, type UserBook } from "@entities/user-book/model/models";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { otherLocale, type Locale } from "@shared/config/locale";
import { Button } from "@shared/ui/button";
import { Card } from "@shared/ui/card";
import { StableText } from "@shared/ui/stable-text/StableText";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@shared/ui/select";
import { libraryMessages } from "../model/messages";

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
    <Card className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 p-4">
      {book.cover ? (
        <div className="relative row-start-1 aspect-[2/3] w-14 overflow-hidden rounded-md border sm:row-span-2 sm:w-24">
          <Image
            src={book.cover}
            alt=""
            fill
            className="object-cover"
            sizes="(min-width: 640px) 96px, 56px"
          />
        </div>
      ) : (
        <div className="row-start-1 flex aspect-[2/3] w-14 items-center justify-center rounded-md border bg-muted px-1 text-center text-xs text-muted-foreground sm:row-span-2 sm:w-24">
          {copy.noCover}
        </div>
      )}
      <div className="col-start-2 flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <h2 className="break-words font-(family-name:--paper-display) text-lg font-bold leading-tight">
            {book.title}
          </h2>
          <p className="break-words text-sm text-muted-foreground">{book.authors.join(", ")}</p>
          {book.description && (
            <p className="line-clamp-3 text-sm text-muted-foreground">{book.description}</p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground hover:text-destructive"
          aria-label={copy.remove(book.title)}
          disabled={pending}
          onClick={() => void run(() => deleteBook.mutateAsync(book.id))}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      <div className="col-span-2 space-y-2 sm:col-span-1 sm:col-start-2">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">{copy.status}</span>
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
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">{copy.rating}</span>
            <div className="flex" role="group" aria-label={copy.rating}>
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
          <p role="status" className="text-sm text-muted-foreground">
            {copy.saving}
          </p>
        )}
        {failure && (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-(--paper-error)">
              <StableText
                text={errorMessage(failure.error, locale)}
                alternatives={[errorMessage(failure.error, alternateLocale)]}
              />
            </p>
            <Button variant="outline" className="min-h-11" onClick={() => void run(failure.action)}>
              <StableText
                text={retryMessage(locale)}
                alternatives={[retryMessage(alternateLocale)]}
              />
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
