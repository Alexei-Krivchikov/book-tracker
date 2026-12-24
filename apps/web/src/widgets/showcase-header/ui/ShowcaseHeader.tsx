import { BookOpen } from "lucide-react";
import Link from "next/link";
import { useAuthSubmissionPending } from "@features/auth/model/AuthDraftProvider";

import { locales, localizedPath, type Locale, type ShowcaseSection } from "@shared/config/locale";
import { headerMessages } from "../model/messages";

import { ThemeToggle } from "@shared/ui/theme-toggle/ThemeToggle";
import styles from "./ShowcaseHeader.module.scss";

export function ShowcaseHeader({ locale, section }: { locale: Locale; section: ShowcaseSection }) {
  const copy = headerMessages[locale];
  const languageDisabled = useAuthSubmissionPending();

  return (
    <header className={styles.header}>
      <div className={`showcase-width ${styles.inner}`}>
        <Link href={localizedPath(locale, "home")} className={styles.brand}>
          <BookOpen size={22} aria-hidden="true" />
          <span>Book Tracker</span>
        </Link>
        <div className={styles.controls}>
          <nav className={styles.localeSwitch} aria-label={copy.language} data-locale={locale}>
            {locales.map((language) => (
              <Link
                key={language}
                href={localizedPath(language, section)}
                scroll={false}
                hrefLang={language}
                lang={language}
                aria-current={language === locale ? "page" : undefined}
                aria-disabled={languageDisabled || undefined}
                onClick={(event) => {
                  if (languageDisabled) event.preventDefault();
                }}
              >
                {language.toUpperCase()}
              </Link>
            ))}
          </nav>
          <ThemeToggle label={copy.theme} />
          {section !== "login" && (
            <Link
              href={localizedPath(locale, "login")}
              className={`paper-button ${styles.loginLink}`}
            >
              {copy.login}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
