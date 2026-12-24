import { UserLibrary } from "@features/user-library/ui/UserLibrary";
import { libraryMessages } from "@features/user-library/model/messages";
import { otherLocale, type Locale } from "@shared/config/locale";
import { StableText } from "@shared/ui/stable-text/StableText";

export default function LibraryPage({ locale }: { locale: Locale }) {
  const copy = libraryMessages[locale];
  const alternate = libraryMessages[otherLocale(locale)];
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-(family-name:--paper-display) text-3xl font-bold sm:text-4xl">
          <StableText text={copy.title} alternatives={[alternate.title]} />
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          <StableText text={copy.description} alternatives={[alternate.description]} />
        </p>
      </div>
      <UserLibrary locale={locale} />
    </div>
  );
}
