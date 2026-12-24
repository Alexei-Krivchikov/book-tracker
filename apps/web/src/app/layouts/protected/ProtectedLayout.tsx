import { auth } from "@shared/auth/auth";
import { isLocale, localizedPath } from "@shared/config/locale";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@widgets/navbar/ui/Navbar";
import React from "react";

export async function ProtectedLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const session = await auth();

  if (!session?.user || session.error) {
    redirect(localizedPath(locale, "login"));
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar locale={locale} />
      <main className="flex-1 flex justify-center px-4 pt-16 bg-muted/30">{children}</main>
    </div>
  );
}
