"use client";

import Link from "next/link";

import { locales, localizedPath, otherLocale, type Locale } from "@shared/config/locale";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { useDemoShelf, type DemoScreen } from "../model/DemoShelfProvider";
import { searchMessages } from "../model/search-messages";
import { DemoThemeToggle } from "./DemoThemeToggle";
import styles from "./demo.module.scss";

const navItems = [
  ["shelf", "navShelf"],
  ["search", "navSearch"],
  ["stats", "navStats"],
] as const satisfies readonly (readonly [DemoScreen, "navShelf" | "navSearch" | "navStats"])[];

export function DemoHeader({ locale }: { locale: Locale }) {
  const copy = searchMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = searchMessages[alternateLocale];
  const { screen, showScreen } = useDemoShelf();

  return (
    <header className={styles.header}>
      <div className={styles.wrap}>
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
          Book Tracker
        </Link>
        <nav className={styles.nav}>
          {navItems.map(([value, key]) => (
            <button
              key={value}
              type="button"
              className={styles.navButton}
              aria-current={screen === value ? "page" : undefined}
              onClick={() => showScreen(value)}
            >
              <LocalizedText text={copy[key]} alternate={alternate[key]} />
            </button>
          ))}
        </nav>
        <div className={styles.tools}>
          <nav className={styles.languages} data-locale={locale} aria-label={copy.language}>
            {locales.map((language) => (
              <Link
                key={language}
                href={localizedPath(language, "demo")}
                scroll={false}
                hrefLang={language}
                lang={language}
                aria-current={language === locale ? "page" : undefined}
                className={styles.languageLink}
              >
                {language.toUpperCase()}
              </Link>
            ))}
          </nav>
          <DemoThemeToggle label={copy.theme} />
          <Link href={localizedPath(locale, "login")} className={styles.loginLink}>
            <LocalizedText text={copy.login} alternate={alternate.login} />
          </Link>
        </div>
      </div>
    </header>
  );
}
