import {
  getLocalizedRoute,
  isProtectedSection,
  localizedPath,
  type Locale,
} from "@shared/config/locale";

export function returnPath(value: string | null | undefined, locale: Locale) {
  const fallback = localizedPath(locale, "books");
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  let url: URL;
  try {
    url = new URL(value, "http://localhost");
  } catch {
    return fallback;
  }
  const route = getLocalizedRoute(url.pathname);
  if (url.origin !== "http://localhost" || !route || !isProtectedSection(route.section)) {
    return fallback;
  }
  url.searchParams.delete("_rsc");
  return localizedPath(locale, route.section) + url.search;
}

export function signInPath(locale: Locale, destination: string) {
  return (
    localizedPath(locale, "login") +
    "?" +
    new URLSearchParams({
      next: returnPath(destination, locale),
    })
  );
}
