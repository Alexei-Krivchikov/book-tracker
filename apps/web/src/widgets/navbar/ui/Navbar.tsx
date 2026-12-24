"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LogOut } from "lucide-react";
import { Button } from "@shared/ui/button";
import { StableText } from "@shared/ui/stable-text/StableText";
import { signOut } from "next-auth/react";
import {
  getLocalizedRoute,
  isProtectedSection,
  locales,
  localizedPath,
  otherLocale,
  type Locale,
} from "@shared/config/locale";
import { ThemeToggle } from "@shared/ui/theme-toggle/ThemeToggle";
import { navbarMessages } from "../model/messages";
import styles from "./Navbar.module.scss";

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
    <header className="border-b bg-card">
      <div className={`showcase-width ${styles.inner}`}>
        <span className={styles.brand}>
          <BookOpen className={styles.brandIcon} size={20} aria-hidden="true" />
          Book Tracker
        </span>
        <nav className={styles.sections} aria-label={copy.sections}>
          {sections.map((item) => (
            <Link
              key={item}
              href={localizedPath(locale, item)}
              aria-current={section === item ? "page" : undefined}
            >
              <StableText text={copy[item]} alternatives={[alternate[item]]} />
            </Link>
          ))}
        </nav>
        <div className={styles.controls}>
          <nav className={styles.languages} aria-label={copy.language}>
            {locales.map((language) => (
              <Link
                key={language}
                href={localizedPath(language, section)}
                scroll={false}
                hrefLang={language}
                lang={language}
                aria-current={language === locale ? "page" : undefined}
              >
                {language.toUpperCase()}
              </Link>
            ))}
          </nav>
          <ThemeToggle label={copy.theme} />
          <Button
            className="size-11 sm:w-auto sm:px-3"
            variant="outline"
            aria-label={copy.logout}
            onClick={logOut}
          >
            <LogOut aria-hidden="true" />
            <span className="hidden sm:inline">
              <StableText text={copy.logout} alternatives={[alternate.logout]} />
            </span>
          </Button>
        </div>
      </div>
    </header>
  );
};
