export const locales = ["ru", "en"] as const;
export type Locale = (typeof locales)[number];

export function otherLocale(locale: Locale): Locale {
  return locale === "ru" ? "en" : "ru";
}

export const defaultLocale: Locale = "ru";
export const localeHeader = "x-book-tracker-locale";

const showcaseSections = ["home", "demo", "login"] as const;
export type ShowcaseSection = (typeof showcaseSections)[number];

const sectionPaths = {
  home: "",
  demo: "/demo",
  login: "/login",
} satisfies Record<ShowcaseSection, string>;

export function isLocale(value: string | null | undefined): value is Locale {
  return locales.some((locale) => locale === value);
}

export function showcasePath(locale: Locale, section: ShowcaseSection) {
  return `/${locale}${sectionPaths[section]}`;
}

export function getShowcaseRoute(pathname: string) {
  const path = pathname.replace(/\/$/, "");
  const [, locale] = path.split("/");
  if (!isLocale(locale)) return undefined;

  const section = showcaseSections.find((value) => showcasePath(locale, value) === path);
  return section === undefined ? undefined : { locale, section };
}
