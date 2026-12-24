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
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar locale={locale} />
      <main className="showcase-width max-w-3xl flex-1 py-6 sm:py-10">{children}</main>
    </div>
  );
}
