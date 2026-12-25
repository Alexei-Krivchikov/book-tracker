import { notFound } from "next/navigation";
import { headers } from "next/headers";

import { LoginPage } from "@pages/login";
import { authMessages } from "@features/auth/model/messages";
import { isLocale } from "@shared/config/locale";
import { sessionUnavailableHeader } from "@shared/api/server-api";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: authMessages[locale].loginTitle, robots: { index: false, follow: false } };
}

export default async function LocalizedLogin({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const unavailable = (await headers()).get(sessionUnavailableHeader);
  return <LoginPage locale={locale} unavailable={unavailable} />;
}
