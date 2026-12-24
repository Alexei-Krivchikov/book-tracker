import { libraryMessages } from "@features/user-library/model/messages";
import LibraryPage from "@pages/library/ui/LibraryPage";
import { isLocale } from "@shared/config/locale";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { title, description } = libraryMessages[locale];
  return { title, description };
}

export default async function LocalizedLibrary({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <LibraryPage locale={locale} />;
}
