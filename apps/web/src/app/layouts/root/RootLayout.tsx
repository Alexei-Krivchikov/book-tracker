import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { defaultLocale, isLocale, localeHeader } from "@shared/config/locale";
import React from "react";
import { Geist } from "next/font/google";

import "@app/styles/globals.css";
import "@shared/ui/paper.css";
import { isTheme, themeCookie } from "@shared/config/theme";

import { geistSans, geistMono } from "@shared/config/fonts";
import { cn } from "@shared/lib/utils";
import { ShowcaseShell } from "./ShowcaseShell";
import { QueryProvider } from "@app/providers/QueryProvider";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: {
    default: "Book Tracker",
    template: "%s | Book Tracker",
  },
  description: "Track your books",
  icons: {
    icon: "/book.svg",
  },
};

type Props = {
  children: React.ReactNode;
};

export async function RootLayout({ children }: Props) {
  const appearance = (await cookies()).get(themeCookie)?.value;
  const requestedLocale = (await headers()).get(localeHeader);
  const locale = isLocale(requestedLocale) ? requestedLocale : defaultLocale;
  return (
    <html
      lang={locale}
      data-theme={isTheme(appearance) ? appearance : undefined}
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-sans",
        geist.variable,
      )}
    >
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          <ShowcaseShell>{children}</ShowcaseShell>
          <ReactQueryDevtools initialIsOpen={false} />
        </QueryProvider>
      </body>
    </html>
  );
}
