import { otherLocale, type Locale } from "@shared/config/locale";
import { bookMessages } from "../model/book-messages";
import { formatMessage } from "@shared/i18n/formatMessage";
import { LocalizedText } from "@shared/i18n/LocalizedText";

import type { SampleBook } from "../model/sample-books";
import { BookCover } from "./BookCover";
import styles from "./SampleBookCard.module.scss";

export function SampleBookCard({
  book,
  locale,
  justAdded = false,
}: {
  book: SampleBook;
  locale: Locale;
  justAdded?: boolean;
}) {
  const copy = bookMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = bookMessages[alternateLocale];
  const { progress } = book;
  const progressLabel = progress && formatProgress(copy.readingProgress, progress);

  return (
    <article
      className={`${styles.card} paper-panel${justAdded ? ` ${styles.enter}` : ""}`}
      data-book-id={book.id}
      data-just-added={justAdded ? "true" : undefined}
    >
      <BookCover book={book} locale={locale} />
      <div className={styles.info}>
        <div className={styles.description}>
          <div>
            <h2>{book.title[locale]}</h2>
            <p>{book.author[locale]}</p>
          </div>
          <div className={styles.alternateDescription} aria-hidden="true">
            <h2>{book.title[alternateLocale]}</h2>
            <p>{book.author[alternateLocale]}</p>
          </div>
        </div>
        <div className={styles.statusRow}>
          <span className={styles.status} data-status={book.status}>
            <LocalizedText
              text={copy.statuses[book.status]}
              alternate={alternate.statuses[book.status]}
            />
          </span>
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
        {progress && progressLabel && (
          <div className={styles.progress}>
            <progress
              className="paper-progress"
              value={progress.pagesRead}
              max={progress.totalPages}
              aria-label={progressLabel}
            />
            <small aria-hidden="true">
              <LocalizedText
                text={progressLabel}
                alternate={formatProgress(alternate.readingProgress, progress)}
              />
            </small>
          </div>
        )}
      </div>
    </article>
  );
}

function formatProgress(template: string, progress: NonNullable<SampleBook["progress"]>) {
  return formatMessage(template, {
    percent: String(Math.round((progress.pagesRead / progress.totalPages) * 100)),
    read: String(progress.pagesRead),
    total: String(progress.totalPages),
  });
}
