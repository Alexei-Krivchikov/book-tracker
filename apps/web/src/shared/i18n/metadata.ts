import type { Metadata } from "next";
import {
  defaultLocale,
  locales,
  localizedPath,
  type Locale,
  type ShowcaseSection,
} from "@shared/config/locale";
import { siteUrl } from "@shared/config/site";

export function localizedMetadata(
  locale: Locale,
  section: Exclude<ShowcaseSection, "login">,
  title: string,
  description: string,
): Metadata {
  const canonical = localizedPath(locale, section);
  const languages = Object.fromEntries(
    locales.map((language) => [language, localizedPath(language, section)]),
  );

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: {
      canonical,
      languages: { ...languages, "x-default": localizedPath(defaultLocale, section) },
    },
    openGraph: {
      title: `${title} | Book Tracker`,
      description,
      url: canonical,
      siteName: "Book Tracker",
      locale: locale === "ru" ? "ru_RU" : "en_US",
      type: "website",
    },
  };
}
