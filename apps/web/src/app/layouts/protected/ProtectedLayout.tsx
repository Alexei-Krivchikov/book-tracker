import { headers } from "next/headers";
import { isLocale } from "@shared/config/locale";
import { notFound } from "next/navigation";
import { Navbar } from "@widgets/navbar/ui/Navbar";
import { ApiError } from "@shared/api/api-error";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { SessionUnavailable } from "./SessionUnavailable";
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
  const unavailable = (await headers()).get("x-book-tracker-session-unavailable");

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar locale={locale} />
      <main className="showcase-width max-w-3xl flex-1 py-6 sm:py-10">
        {unavailable === null ? (
          children
        ) : (
          <SessionUnavailable
            message={errorMessage(new ApiError("API_UNAVAILABLE", 502, unavailable), locale)}
            retry={retryMessage(locale)}
          />
        )}
      </main>
    </div>
  );
}
