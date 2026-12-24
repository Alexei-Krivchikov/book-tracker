"use client";

import Link from "next/link";

import { localizedPath, otherLocale, type Locale } from "@shared/config/locale";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { SiteHeader } from "@shared/ui/site-header/SiteHeader";
import { useDemoShelf, type DemoScreen } from "../model/DemoShelfProvider";
import { searchMessages } from "../model/search-messages";

const navItems = [
  ["shelf", "navShelf"],
  ["search", "navSearch"],
  ["stats", "navStats"],
] as const satisfies readonly (readonly [DemoScreen, "navShelf" | "navSearch" | "navStats"])[];

export function DemoHeader({ locale }: { locale: Locale }) {
  const copy = searchMessages[locale];
  const alternate = searchMessages[otherLocale(locale)];
  const { screen, showScreen } = useDemoShelf();

  return (
    <SiteHeader
      locale={locale}
      section="demo"
      labels={{ language: copy.language, theme: copy.theme }}
      navigation={navItems.map(([value, key]) => (
        <button
          key={value}
          type="button"
          aria-current={screen === value ? "page" : undefined}
          onClick={() => showScreen(value)}
        >
          <LocalizedText text={copy[key]} alternate={alternate[key]} />
        </button>
      ))}
      actions={
        <Link href={localizedPath(locale, "login")}>
          <LocalizedText text={copy.login} alternate={alternate.login} />
        </Link>
      }
    />
  );
}
