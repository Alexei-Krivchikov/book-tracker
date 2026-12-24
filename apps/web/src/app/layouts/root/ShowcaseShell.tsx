"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, type ReactNode } from "react";

import { DemoShelfProvider } from "@modules/demo/client";
import { AuthDraftProvider } from "@features/auth/model/AuthDraftProvider";
import { SearchDraftProvider } from "@features/book-search/model/SearchDraftProvider";
import { LibraryFilterProvider } from "@features/user-library/model/LibraryFilterProvider";
import { defaultLocale, getLocalizedRoute, isProtectedSection } from "@shared/config/locale";
import { ShowcaseHeader } from "@widgets/showcase-header/ui/ShowcaseHeader";

export function ShowcaseShell({ children }: { children: ReactNode }) {
  const route = getLocalizedRoute(usePathname() ?? "");
  const locale = route?.locale ?? defaultLocale;

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const content = (
    <>
      {route && !isProtectedSection(route.section) && route.section !== "demo" && (
        <ShowcaseHeader locale={locale} section={route.section} />
      )}
      {children}
    </>
  );

  const section = route?.section;
  const wrapped = (
    <>
      {section === "login" && <AuthDraftProvider>{content}</AuthDraftProvider>}
      {section === "books" && <SearchDraftProvider>{content}</SearchDraftProvider>}
      {section === "library" && <LibraryFilterProvider>{content}</LibraryFilterProvider>}
      {section !== "login" && section !== "books" && section !== "library" && content}
    </>
  );
  return <DemoShelfProvider>{wrapped}</DemoShelfProvider>;
}
