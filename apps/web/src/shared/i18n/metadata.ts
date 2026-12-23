import type { Metadata } from "next";
import {
  defaultLocale,
  locales,
  showcasePath,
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
  const canonical = showcasePath(locale, section);
  const languages = Object.fromEntries(
    locales.map((language) => [language, showcasePath(language, section)]),
  );

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: {
      canonical,
      languages: { ...languages, "x-default": showcasePath(defaultLocale, section) },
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
