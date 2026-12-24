import { UserLibrary } from "@features/user-library/ui/UserLibrary";
import { libraryMessages } from "@features/user-library/model/messages";
import type { Locale } from "@shared/config/locale";

export default function LibraryPage({ locale }: { locale: Locale }) {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-(family-name:--paper-display) text-3xl font-bold sm:text-4xl">
        {libraryMessages[locale].title}
      </h1>
      <UserLibrary locale={locale} />
    </div>
  );
}
