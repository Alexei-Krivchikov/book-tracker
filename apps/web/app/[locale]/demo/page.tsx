import { notFound } from "next/navigation";

import { DemoExperience } from "@modules/demo";
import { searchMessages, shelfMessages } from "@modules/demo/copy";
import { isLocale } from "@shared/config/locale";
import { localizedMetadata } from "@shared/i18n/metadata";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { shelf } = shelfMessages[locale];
  const { hint } = searchMessages[locale];
  return localizedMetadata(locale, "demo", shelf, hint);
}

export default async function Demo({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return <DemoExperience locale={locale} />;
}
