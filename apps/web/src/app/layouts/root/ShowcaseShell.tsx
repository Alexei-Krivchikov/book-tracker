"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, type ReactNode } from "react";

import { DemoShelfProvider } from "@modules/demo/client";
import { AuthDraftProvider } from "@features/auth/model/AuthDraftProvider";
import { defaultLocale, getLocalizedRoute, isProtectedSection } from "@shared/config/locale";
import { ShowcaseHeader } from "@widgets/showcase-header/ui/ShowcaseHeader";

export function ShowcaseShell({ children }: { children: ReactNode }) {
  const route = getLocalizedRoute(usePathname() ?? "");
  const locale = route?.locale ?? defaultLocale;

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <DemoShelfProvider>
      {route && !isProtectedSection(route.section) && (
        <ShowcaseHeader locale={locale} section={route.section} />
      )}
      {route?.section === "login" ? <AuthDraftProvider>{children}</AuthDraftProvider> : children}
    </DemoShelfProvider>
  );
}
