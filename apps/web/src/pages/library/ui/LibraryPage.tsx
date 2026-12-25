import { UserLibrary } from "@features/user-library/ui/UserLibrary";
import { libraryMessages } from "@features/user-library/model/messages";
import { otherLocale, type Locale } from "@shared/config/locale";
import { StableText } from "@shared/ui/stable-text/StableText";

export default function LibraryPage({ locale }: { locale: Locale }) {
  const copy = libraryMessages[locale];
  const alternate = libraryMessages[otherLocale(locale)];
  return (
    <>
      <div>
        <h1 className="paper-title">
          <StableText text={copy.title} alternatives={[alternate.title]} />
        </h1>
        <p className="paper-subtitle">
          <StableText text={copy.description} alternatives={[alternate.description]} />
        </p>
      </div>
      <UserLibrary locale={locale} />
    </>
  );
}
