import { NextResponse, type NextRequest } from "next/server";

import { sessionStatus } from "@shared/api/server-api";
import { sessionCookie } from "@shared/auth/session-cookie";
import { returnPath, signInPath } from "@shared/auth/session-paths";
import {
  defaultLocale,
  getLocalizedRoute,
  isProtectedSection,
  localeHeader,
  localizedPath,
  type Locale,
} from "@shared/config/locale";

function forwardLocale(request: NextRequest, locale: Locale, unavailable?: { requestId?: string }) {
  const headers = new Headers(request.headers);
  headers.set(localeHeader, locale);
  headers.delete("x-book-tracker-session-unavailable");
  if (unavailable) headers.set("x-book-tracker-session-unavailable", unavailable.requestId ?? "");
  const response = NextResponse.next({ request: { headers } });
  if (unavailable) response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function redirectPrivate(request: NextRequest, path: string) {
  const response = NextResponse.redirect(new URL(path, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

async function protect(request: NextRequest, locale: Locale, login: boolean) {
  const token = request.cookies.get(sessionCookie)?.value;
  const session = token ? await sessionStatus(token) : ({ state: "ended" } as const);
  if (login && session.state === "active") {
    return redirectPrivate(request, returnPath(request.nextUrl.searchParams.get("next"), locale));
  }
  if (!login && session.state === "ended") {
    const destination = request.nextUrl.pathname + request.nextUrl.search;
    return redirectPrivate(request, signInPath(locale, destination));
  }
  return forwardLocale(
    request,
    locale,
    !login && session.state === "unavailable" ? session : undefined,
  );
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const path = pathname.replace(/\/$/, "");
  const legacyRoute = getLocalizedRoute(`/${defaultLocale}${path}`);
  if (legacyRoute && legacyRoute.section !== "demo") {
    const url = request.nextUrl.clone();
    url.pathname = localizedPath(legacyRoute.locale, legacyRoute.section);
    return NextResponse.redirect(url);
  }

  const route = getLocalizedRoute(path);
  if (!route) return NextResponse.next();
  if (route.section === "login" || isProtectedSection(route.section)) {
    return protect(request, route.locale, route.section === "login");
  }
  return forwardLocale(request, route.locale);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|book.svg).*)"],
};
