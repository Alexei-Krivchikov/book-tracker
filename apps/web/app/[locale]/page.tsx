import { notFound } from "next/navigation";

import { ShowcasePage } from "@pages/showcase/ui/ShowcasePage";
import { isLocale } from "@shared/config/locale";
import { showcaseMessages } from "@pages/showcase/model/messages";
import { localizedMetadata } from "@shared/i18n/metadata";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { title, description } = showcaseMessages[locale];
  return localizedMetadata(locale, "home", title, description);
}

export default async function Landing({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return <ShowcasePage locale={locale} />;
}
