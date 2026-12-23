"use client";

import { useState } from "react";
import { errorMessage } from "@shared/api/error-messages";
import { defaultLocale, type Locale } from "@shared/config/locale";
import type { Book } from "@entities/book/model/book";
import { Button } from "@shared/ui/button";
import { UserBookStatus } from "@entities/user-book/model/models";
import { useQueryClient } from "@tanstack/react-query";
import { userBookKeys } from "@entities/user-book/model/keys";
import { useAddUserBookMutation } from "@entities/user-book/api";

type Props = {
  book: Book;
  locale?: Locale;
};

const buttonCopy = {
  ru: { add: "В библиотеку", adding: "Добавляем...", added: "В библиотеке" },
  en: { add: "Add to library", adding: "Adding...", added: "In library" },
};

export const AddToLibraryButton = ({ book, locale = defaultLocale }: Props) => {
  const copy = buttonCopy[locale];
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
    return copy.add;
  };

  return (
    <div className="flex flex-col gap-1">
      <Button
        onClick={handleAdd}
        disabled={addBook.isPending || isAdded}
        variant={isAdded ? "outline" : "secondary"}
      >
        {getButtonText()}
      </Button>
      {addBook.error && !isAdded && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(addBook.error, locale)}
        </p>
      )}
    </div>
  );
};
