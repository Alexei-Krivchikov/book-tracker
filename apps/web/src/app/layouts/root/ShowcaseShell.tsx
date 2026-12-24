"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, type ReactNode } from "react";

import { DemoShelfProvider } from "@modules/demo/client";
import { AuthDraftProvider } from "@features/auth/model/AuthDraftProvider";
import { SearchDraftProvider } from "@features/book-search/model/SearchDraftProvider";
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
      {route && !isProtectedSection(route.section) && (
        <ShowcaseHeader locale={locale} section={route.section} />
      )}
      {children}
    </>
  );

  const section = route?.section;
  return (
    <DemoShelfProvider>
      {section === "login" && <AuthDraftProvider>{content}</AuthDraftProvider>}
      {section === "books" && <SearchDraftProvider>{content}</SearchDraftProvider>}
      {section !== "login" && section !== "books" && content}
    </DemoShelfProvider>
  );
}
