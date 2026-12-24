import { BookSearch } from "@features/book-search/ui/BookSearch";
import { bookSearchMessages } from "@features/book-search/model/messages";
import type { Locale } from "@shared/config/locale";

export default function BooksPage({ locale }: { locale: Locale }) {
  const copy = bookSearchMessages[locale];
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-(family-name:--paper-display) text-3xl font-bold sm:text-4xl">
          {copy.title}
        </h1>
        <p className="mt-2 text-muted-foreground">{copy.description}</p>
      </div>
      <BookSearch locale={locale} />
    </div>
  );
}
