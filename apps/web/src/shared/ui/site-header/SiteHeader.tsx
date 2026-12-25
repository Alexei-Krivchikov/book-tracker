"use client";

import Link, { type LinkProps } from "next/link";
import type { ReactNode } from "react";

import { locales, localizedPath, type Locale, type LocalizedSection } from "@shared/config/locale";
import { ThemeToggle } from "@shared/ui/theme-toggle/ThemeToggle";
import styles from "./SiteHeader.module.scss";

type Props = {
  locale: Locale;
  section: LocalizedSection;
  labels: { language: string; theme: string; sections?: string };
  navigation?: ReactNode;
  actions?: ReactNode;
  feedback?: ReactNode;
  languageDisabled?: boolean;
  languageHref?: (language: Locale) => LinkProps["href"];
};

export function SiteHeader({
  locale,
  section,
  labels,
  navigation,
  actions,
  feedback,
  languageDisabled = false,
  languageHref,
}: Props) {
  return (
    <header className={styles.header}>
      <div className={`showcase-width ${styles.inner}`}>
        <Link href={localizedPath(locale, "home")} className={styles.brand}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15M17 3v9l2-2 2 2V4" />
          </svg>
          <span>Book Tracker</span>
        </Link>
        {navigation && (
          <nav className={styles.navigation} aria-label={labels.sections}>
            {navigation}
          </nav>
        )}
        <div className={styles.tools}>
          <nav className={styles.languages} data-locale={locale} aria-label={labels.language}>
            {locales.map((language) => (
              <Link
                key={language}
                href={languageHref?.(language) ?? localizedPath(language, section)}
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
          <ThemeToggle label={labels.theme} />
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      </div>
      {feedback}
    </header>
  );
}
