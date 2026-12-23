import { BookOpen } from "lucide-react";
import Link from "next/link";

import { locales, showcasePath, type Locale, type ShowcaseSection } from "@shared/config/locale";
import { headerMessages } from "../model/messages";

import { ThemeToggle } from "./ThemeToggle";
import styles from "./ShowcaseHeader.module.scss";

export function ShowcaseHeader({ locale, section }: { locale: Locale; section: ShowcaseSection }) {
  const copy = headerMessages[locale];

  return (
    <header className={styles.header}>
      <div className={`showcase-width ${styles.inner}`}>
        <Link href={showcasePath(locale, "home")} className={styles.brand}>
          <BookOpen size={22} aria-hidden="true" />
          <span>Book Tracker</span>
        </Link>
        <div className={styles.controls}>
          <nav className={styles.localeSwitch} aria-label={copy.language} data-locale={locale}>
            {locales.map((language) => (
              <Link
                key={language}
                href={showcasePath(language, section)}
                scroll={false}
                hrefLang={language}
                lang={language}
                aria-current={language === locale ? "page" : undefined}
              >
                {language.toUpperCase()}
              </Link>
            ))}
          </nav>
          <ThemeToggle label={copy.theme} />
          <Link
            href={showcasePath(locale, "login")}
            className={`paper-button ${styles.loginLink}`}
            aria-current={section === "login" ? "page" : undefined}
          >
            {copy.login}
          </Link>
        </div>
      </div>
    </header>
  );
}
