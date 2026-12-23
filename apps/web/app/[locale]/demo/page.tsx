import { notFound } from "next/navigation";

import { DemoShelf } from "@features/demo-shelf/ui/DemoShelf";
import { isLocale } from "@shared/config/locale";
import { shelfMessages } from "@features/demo-shelf/model/messages";
import { localizedMetadata } from "@shared/i18n/metadata";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { shelf, shelfIntro } = shelfMessages[locale];
  return localizedMetadata(locale, "demo", shelf, shelfIntro);
}

export default async function Demo({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return <DemoShelf locale={locale} />;
}
