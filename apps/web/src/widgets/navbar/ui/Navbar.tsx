"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { clearReaderData, clientFetch } from "@shared/api/clientFetch";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { notifyReaderSessionChanged } from "@shared/auth/session-events";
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
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<unknown>(null);

  useEffect(() => {
    function reloadRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }

    window.addEventListener("pageshow", reloadRestoredPage);
    return () => window.removeEventListener("pageshow", reloadRestoredPage);
  }, []);

  async function logOut() {
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await clientFetch("/auth/web-session", { method: "DELETE" }, { reader: false });
      clearReaderData();
      notifyReaderSessionChanged();
      window.location.replace(localizedPath(locale, "login"));
    } catch (error) {
      setLogoutError(error);
      setLoggingOut(false);
    }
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
        <button type="button" aria-label={copy.logout} disabled={loggingOut} onClick={logOut}>
          <LogOut size={16} aria-hidden="true" />
          <span className="hidden sm:inline">
            <StableText text={copy.logout} alternatives={[alternate.logout]} />
          </span>
        </button>
      }
      feedback={
        logoutError !== null && (
          <div className="showcase-width flex flex-wrap items-center gap-3 pb-3">
            <p role="alert">{errorMessage(logoutError, locale)}</p>
            <button type="button" className="paper-button" onClick={logOut}>
              {retryMessage(locale)}
            </button>
          </div>
        )
      }
    />
  );
};
