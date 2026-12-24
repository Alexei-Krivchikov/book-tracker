"use client";

import Link from "next/link";
import { Button } from "@shared/ui/button";
import { signOut } from "next-auth/react";
import { localizedPath, type Locale } from "@shared/config/locale";

export const Navbar = ({ locale }: { locale: Locale }) => {
  async function logOut() {
    const login = localizedPath(locale, "login");
    await signOut({ redirect: false, redirectTo: login });
    window.location.assign(login);
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b bg-background/80 backdrop-blur-md">
      <div className="max-w-5xl mx-auto flex items-center justify-between p-4">
        <div className="flex gap-4">
          <Link href={localizedPath(locale, "books")}>Поиск</Link>
          <Link href={localizedPath(locale, "library")}>Библиотека</Link>
        </div>
        <Button variant="outline" onClick={logOut}>
          Выйти
        </Button>
      </div>
    </header>
  );
};
