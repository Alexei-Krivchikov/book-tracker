export const locales = ["ru", "en"] as const;
export type Locale = (typeof locales)[number];

export function otherLocale(locale: Locale): Locale {
  return locale === "ru" ? "en" : "ru";
}

export const defaultLocale: Locale = "ru";
export const localeHeader = "x-book-tracker-locale";

const showcaseSections = ["home", "demo", "login"] as const;
export type ShowcaseSection = (typeof showcaseSections)[number];
const protectedSections = ["books", "library"] as const;
type ProtectedSection = (typeof protectedSections)[number];
export type LocalizedSection = ShowcaseSection | ProtectedSection;
const localizedSections = [...showcaseSections, ...protectedSections];

const sectionPaths = {
  home: "",
  demo: "/demo",
  login: "/login",
  books: "/books",
  library: "/library",
} satisfies Record<LocalizedSection, string>;

export function isLocale(value: string | null | undefined): value is Locale {
  return locales.some((locale) => locale === value);
}

export function localizedPath(locale: Locale, section: LocalizedSection) {
  return `/${locale}${sectionPaths[section]}`;
}

export function isProtectedSection(section: LocalizedSection): section is ProtectedSection {
  return protectedSections.some((value) => value === section);
}

export function getLocalizedRoute(pathname: string) {
  const path = pathname.replace(/\/$/, "");
  const [, locale] = path.split("/");
  if (!isLocale(locale)) return undefined;

  const section = localizedSections.find((value) => localizedPath(locale, value) === path);
  return section === undefined ? undefined : { locale, section };
}
