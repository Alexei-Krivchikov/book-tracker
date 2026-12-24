import { notFound } from "next/navigation";

import { LoginPage } from "@pages/login";
import { authMessages } from "@features/auth/model/messages";
import { isLocale } from "@shared/config/locale";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: authMessages[locale].loginTitle, robots: { index: false, follow: false } };
}

export default async function LocalizedLogin({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <LoginPage locale={locale} />;
}
