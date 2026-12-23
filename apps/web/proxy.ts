import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@shared/auth/auth";
import { defaultLocale, getShowcaseRoute, localeHeader, showcasePath } from "@shared/config/locale";

const protect = auth((req) => {
  const isLoggedIn = !!req.auth;
  const isLoginPage = req.nextUrl.pathname.startsWith("/login");
  const hasRefreshError = req.auth?.error === "RefreshAccessTokenError";

  if (!isLoggedIn || hasRefreshError) {
    if (!isLoginPage) {
      return Response.redirect(new URL("/login", req.url));
    }
  }

  if (isLoggedIn && !hasRefreshError && isLoginPage) {
    return Response.redirect(new URL("/books", req.url));
  }
});

export default function proxy(request: NextRequest, event: Parameters<typeof protect>[1]) {
  const { pathname } = request.nextUrl;
  if (pathname === "/") {
    return NextResponse.redirect(new URL(showcasePath(defaultLocale, "home"), request.url));
  }

  if (pathname === "/design-kit") return NextResponse.next();

  const route = getShowcaseRoute(pathname);
  if (route) {
    const headers = new Headers(request.headers);
    headers.set(localeHeader, route.locale);
    return NextResponse.next({ request: { headers } });
  }

  return protect(request, event);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|book.svg).*)"],
};
