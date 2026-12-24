import type { Locale } from "@shared/config/locale";

import { sampleBooks } from "../model/sample-books";
import { BookCover } from "./BookCover";
import { SampleBookCard } from "./SampleBookCard";

export function DemoShelfCoverPreview({ locale }: { locale: Locale }) {
  return sampleBooks
    .slice(0, 3)
    .map((book) => <BookCover key={book.id} book={book} locale={locale} />);
}

export function DemoShelfSampleCard({ locale }: { locale: Locale }) {
  return <SampleBookCard book={sampleBooks[0]} locale={locale} framed />;
}
