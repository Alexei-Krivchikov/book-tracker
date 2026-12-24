import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@shared/auth/auth";
import {
  defaultLocale,
  getLocalizedRoute,
  isProtectedSection,
  localeHeader,
  localizedPath,
  type Locale,
} from "@shared/config/locale";

function forwardLocale(request: NextRequest, locale: Locale) {
  const headers = new Headers(request.headers);
  headers.set(localeHeader, locale);
  return NextResponse.next({ request: { headers } });
}

const protect = auth((request) => {
  const route = getLocalizedRoute(request.nextUrl.pathname);
  if (!route) return NextResponse.next();

  const { locale, section } = route;
  const signedIn = Boolean(request.auth?.user) && !request.auth?.error;
  if (section === "login" && signedIn) {
    return NextResponse.redirect(new URL(localizedPath(locale, "books"), request.url));
  }
  if (isProtectedSection(section) && !signedIn) {
    return NextResponse.redirect(new URL(localizedPath(locale, "login"), request.url));
  }
  return forwardLocale(request, locale);
});

export default function proxy(request: NextRequest, event: Parameters<typeof protect>[1]) {
  const { pathname } = request.nextUrl;
  const path = pathname.replace(/\/$/, "");
  const legacyRoute = getLocalizedRoute(`/${defaultLocale}${path}`);
  if (
    legacyRoute &&
    (path === "" || path === "/login" || isProtectedSection(legacyRoute.section))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = localizedPath(legacyRoute.locale, legacyRoute.section);
    return NextResponse.redirect(url);
  }

  const route = getLocalizedRoute(path);
  if (!route) return NextResponse.next();
  if (route.section === "login" || isProtectedSection(route.section)) {
    return protect(request, event);
  }
  return forwardLocale(request, route.locale);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|book.svg).*)"],
};
