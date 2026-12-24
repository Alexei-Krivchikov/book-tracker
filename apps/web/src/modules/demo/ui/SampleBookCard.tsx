import { otherLocale, type Locale } from "@shared/config/locale";
import { formatMessage } from "@shared/i18n/formatMessage";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { bookMessages } from "../model/book-messages";
import type { SampleBook } from "../model/sample-books";
import { BookCover } from "./BookCover";
import styles from "./demo.module.scss";

const statusClasses = {
  reading: styles.s1,
  read: styles.s2,
  planned: styles.s3,
} as const;

export function SampleBookCard({
  book,
  locale,
  framed = false,
}: {
  book: SampleBook;
  locale: Locale;
  framed?: boolean;
}) {
  const copy = bookMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = bookMessages[alternateLocale];
  const { progress } = book;
  const progressLabel =
    progress &&
    formatMessage(copy.readingProgress, {
      percent: String(Math.round((progress.pagesRead / progress.totalPages) * 100)),
      read: String(progress.pagesRead),
      total: String(progress.totalPages),
    });
  const alternateProgressLabel =
    progress &&
    formatMessage(alternate.readingProgress, {
      percent: String(Math.round((progress.pagesRead / progress.totalPages) * 100)),
      read: String(progress.pagesRead),
      total: String(progress.totalPages),
    });

  return (
    <article
      className={`${styles.book}${framed ? ` ${styles.sampleCard} paper-panel` : ""}`}
      data-id={book.id}
      data-book-id={book.id}
    >
      <BookCover book={book} locale={locale} />
      <div>
        <h3 className={styles.h3}>
          <LocalizedText text={book.title[locale]} alternate={book.title[alternateLocale]} />
        </h3>
        <p className={styles.bookAuthor}>
          <LocalizedText text={book.author[locale]} alternate={book.author[alternateLocale]} />
        </p>
      </div>
      <div>
        <div className={`${styles.status} ${statusClasses[book.status]}`}>
          <LocalizedText
            text={copy.statuses[book.status]}
            alternate={alternate.statuses[book.status]}
          />
          {book.rating && (
            <span
              className={styles.stars}
              role="img"
              aria-label={formatMessage(copy.rating, { rating: String(book.rating) })}
            >
              {"★".repeat(book.rating)}
              {"☆".repeat(5 - book.rating)}
            </span>
          )}
        </div>
        {progress && progressLabel && alternateProgressLabel && (
          <>
            <div className={styles.track} aria-hidden="true">
              <div
                style={{
                  width: `${Math.round((progress.pagesRead / progress.totalPages) * 100)}%`,
                }}
              />
            </div>
            <small className={styles.small}>
              <LocalizedText text={progressLabel} alternate={alternateProgressLabel} />
            </small>
          </>
        )}
      </div>
    </article>
  );
}
