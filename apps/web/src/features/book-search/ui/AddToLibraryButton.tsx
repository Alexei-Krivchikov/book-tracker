"use client";

import { useState } from "react";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { defaultLocale, locales, otherLocale, type Locale } from "@shared/config/locale";
import type { Book } from "@entities/book/model/book";
import { Button } from "@shared/ui/button";
import { StableText } from "@shared/ui/stable-text/StableText";
import { UserBookStatus } from "@entities/user-book/model/models";
import { useQueryClient } from "@tanstack/react-query";
import { userBookKeys } from "@entities/user-book/model/keys";
import { useAddUserBookMutation } from "@entities/user-book/api";
import { bookSearchMessages } from "../model/messages";

const actionLabels = locales.flatMap((locale) => {
  const { add, adding, added } = bookSearchMessages[locale];
  return [add, adding, added, retryMessage(locale)];
});

type Props = {
  book: Book;
  locale?: Locale;
};

export const AddToLibraryButton = ({ book, locale = defaultLocale }: Props) => {
  const copy = bookSearchMessages[locale];
  const [isAddedLocally, setIsAddedLocally] = useState(book.isAdded);

  const addBook = useAddUserBookMutation();
  const queryClient = useQueryClient();
  const isAdded = book.isAdded || isAddedLocally;

  const handleAdd = () => {
    if (isAdded || addBook.isPending) return;

    addBook.mutate(
      {
        externalId: book.externalId,
        title: book.title,
        authors: book.authors,
        description: book.description,
        cover: book.cover,
        status: UserBookStatus.PLANNED,
      },
      {
        onSuccess: async () => {
          setIsAddedLocally(true);

          await queryClient.invalidateQueries({
            queryKey: userBookKeys.all,
          });
        },
      },
    );
  };

  const getButtonText = () => {
    if (isAdded) return copy.added;
    if (addBook.isPending) return copy.adding;
    if (addBook.error) return retryMessage(locale);
    return copy.add;
  };

  return (
    <div className="flex flex-col gap-1">
      <Button
        className="min-h-11 self-start"
        onClick={handleAdd}
        disabled={addBook.isPending || isAdded}
        variant={isAdded ? "outline" : "secondary"}
      >
        <StableText text={getButtonText()} alternatives={actionLabels} />
      </Button>
      {addBook.error && !isAdded && (
        <p role="alert" className="text-sm text-(--paper-error)">
          <StableText
            text={errorMessage(addBook.error, locale)}
            alternatives={[errorMessage(addBook.error, otherLocale(locale))]}
          />
        </p>
      )}
    </div>
  );
};
