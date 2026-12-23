"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, type ReactNode } from "react";

import { DemoShelfProvider } from "@features/demo-shelf/model/DemoShelfProvider";
import { defaultLocale, getShowcaseRoute } from "@shared/config/locale";
import { ShowcaseHeader } from "@widgets/showcase-header/ui/ShowcaseHeader";

export function ShowcaseShell({ children }: { children: ReactNode }) {
  const route = getShowcaseRoute(usePathname() ?? "");
  const locale = route?.locale ?? defaultLocale;

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <DemoShelfProvider>
      {route && <ShowcaseHeader locale={locale} section={route.section} />}
      {children}
    </DemoShelfProvider>
  );
}
