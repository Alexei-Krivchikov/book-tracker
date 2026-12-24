import { BookSearch } from "@features/book-search/ui/BookSearch";
import { bookSearchMessages } from "@features/book-search/model/messages";
import { otherLocale, type Locale } from "@shared/config/locale";
import { StableText } from "@shared/ui/stable-text/StableText";

export default function BooksPage({ locale }: { locale: Locale }) {
  const copy = bookSearchMessages[locale];
  const alternate = bookSearchMessages[otherLocale(locale)];
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-(family-name:--paper-display) text-3xl font-bold sm:text-4xl">
          <StableText text={copy.title} alternatives={[alternate.title]} />
        </h1>
        <p className="mt-2 text-muted-foreground">
          <StableText text={copy.description} alternatives={[alternate.description]} />
        </p>
      </div>
      <BookSearch locale={locale} />
    </div>
  );
}
