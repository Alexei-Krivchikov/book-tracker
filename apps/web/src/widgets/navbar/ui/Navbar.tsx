"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import {
  getLocalizedRoute,
  isProtectedSection,
  localizedPath,
  otherLocale,
  type Locale,
} from "@shared/config/locale";
import { SiteHeader } from "@shared/ui/site-header/SiteHeader";
import { StableText } from "@shared/ui/stable-text/StableText";
import { navbarMessages } from "../model/messages";

const sections = ["books", "library"] as const;

export const Navbar = ({ locale }: { locale: Locale }) => {
  const route = getLocalizedRoute(usePathname() ?? "");
  const section = route && isProtectedSection(route.section) ? route.section : "books";
  const copy = navbarMessages[locale];
  const alternate = navbarMessages[otherLocale(locale)];

  async function logOut() {
    const login = localizedPath(locale, "login");
    await signOut({ redirect: false, redirectTo: login });
    window.location.assign(login);
  }

  return (
    <SiteHeader
      locale={locale}
      section={section}
      labels={copy}
      navigation={sections.map((item) => (
        <Link
          key={item}
          href={localizedPath(locale, item)}
          aria-current={section === item ? "page" : undefined}
        >
          <StableText text={copy[item]} alternatives={[alternate[item]]} />
        </Link>
      ))}
      actions={
        <button type="button" aria-label={copy.logout} onClick={logOut}>
          <LogOut size={16} aria-hidden="true" />
          <span className="hidden sm:inline">
            <StableText text={copy.logout} alternatives={[alternate.logout]} />
          </span>
        </button>
      }
    />
  );
};
