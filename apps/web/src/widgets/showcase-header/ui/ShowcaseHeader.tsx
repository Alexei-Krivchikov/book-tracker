import Link from "next/link";

import { useAuthSubmissionPending } from "@features/auth/model/AuthDraftProvider";
import {
  localizedPath,
  otherLocale,
  type Locale,
  type ShowcaseSection,
} from "@shared/config/locale";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { SiteHeader } from "@shared/ui/site-header/SiteHeader";
import { headerMessages } from "../model/messages";

export function ShowcaseHeader({ locale, section }: { locale: Locale; section: ShowcaseSection }) {
  const copy = headerMessages[locale];

  return (
    <SiteHeader
      locale={locale}
      section={section}
      labels={copy}
      languageDisabled={useAuthSubmissionPending()}
      actions={
        section !== "login" && (
          <Link href={localizedPath(locale, "login")}>
            <LocalizedText
              text={copy.login}
              alternate={headerMessages[otherLocale(locale)].login}
            />
          </Link>
        )
      }
    />
  );
}
