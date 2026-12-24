import { UserLibrary } from "@features/user-library/ui/UserLibrary";
import { libraryMessages } from "@features/user-library/model/messages";
import { otherLocale, type Locale } from "@shared/config/locale";
import { StableText } from "@shared/ui/stable-text/StableText";

export default function LibraryPage({ locale }: { locale: Locale }) {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-(family-name:--paper-display) text-3xl font-bold sm:text-4xl">
        <StableText
          text={libraryMessages[locale].title}
          alternatives={[libraryMessages[otherLocale(locale)].title]}
        />
      </h1>
      <UserLibrary locale={locale} />
    </div>
  );
}
