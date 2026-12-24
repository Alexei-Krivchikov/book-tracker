"use client";

import { otherLocale, type Locale } from "@shared/config/locale";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { useDemoShelf, type DemoScreen } from "../model/DemoShelfProvider";
import { searchMessages } from "../model/search-messages";
import styles from "./DemoNav.module.scss";

const items = [
  ["shelf", "navShelf"],
  ["search", "navSearch"],
  ["stats", "navStats"],
] as const satisfies readonly (readonly [DemoScreen, "navShelf" | "navSearch" | "navStats"])[];

export function DemoNav({ locale }: { locale: Locale }) {
  const copy = searchMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = searchMessages[alternateLocale];
  const { screen, showScreen } = useDemoShelf();

  return (
    <nav className={styles.nav} aria-label={copy.navLabel}>
      {items.map(([value, key]) => (
        <button
          key={value}
          type="button"
          className="paper-button paper-filter"
          aria-pressed={screen === value}
          onClick={() => showScreen(value)}
        >
          <LocalizedText text={copy[key]} alternate={alternate[key]} />
        </button>
      ))}
    </nav>
  );
}
