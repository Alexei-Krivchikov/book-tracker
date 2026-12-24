import { bookSearchMessages } from "@features/book-search/model/messages";
import BooksPage from "@pages/books/ui/BooksPage";
import { isLocale } from "@shared/config/locale";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { title, description } = bookSearchMessages[locale];
  return { title, description };
}

export default async function LocalizedBooks({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <BooksPage locale={locale} />;
}
