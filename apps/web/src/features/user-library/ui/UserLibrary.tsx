"use client";

import Link from "next/link";
import { useUserBooksQuery } from "@entities/user-book/api";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { defaultLocale, localizedPath, otherLocale, type Locale } from "@shared/config/locale";
import { StableText } from "@shared/ui/stable-text/StableText";
import { libraryFilters, useLibraryFilter } from "../model/LibraryFilterProvider";
import { libraryMessages } from "../model/messages";
import { LibraryBookCard } from "./LibraryBookCard";
import styles from "./UserLibrary.module.scss";

export function UserLibrary({ locale = defaultLocale }: { locale?: Locale }) {
  const copy = libraryMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = libraryMessages[alternateLocale];
  const { data: books, error, isFetching, isPending, refetch } = useUserBooksQuery();
  const { filter, setFilter } = useLibraryFilter();
  const allBooks = books ?? [];
  const visibleBooks =
    filter === "all" ? allBooks : allBooks.filter((book) => book.status === filter);
  const labels = { all: copy.all, ...copy.statuses };
  const alternateLabels = { all: alternate.all, ...alternate.statuses };

  return (
    <div className={styles.library}>
      {(isPending || (isFetching && error)) && (
        <p role="status" className={`${styles.notice} paper-panel`}>
          <span className={styles.spinner} aria-hidden="true" />
          <StableText text={copy.loading} alternatives={[alternate.loading]} />
        </p>
      )}
      {error && !isFetching && (
        <div className={`${styles.error} paper-panel`}>
          <p role="alert" className={styles.errorText}>
            <StableText
              text={errorMessage(error, locale)}
              alternatives={[errorMessage(error, alternateLocale)]}
            />
          </p>
          <button type="button" className="paper-button" onClick={() => void refetch()}>
            <StableText
              text={retryMessage(locale)}
              alternatives={[retryMessage(alternateLocale)]}
            />
          </button>
        </div>
      )}
      {allBooks.length > 0 && (
        <>
          <div className={styles.filters} role="group" aria-label={copy.filterLabel}>
            {libraryFilters.map((value) => (
              <button
                key={value}
                type="button"
                className="paper-button paper-filter"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                <StableText text={labels[value]} alternatives={[alternateLabels[value]]} />
              </button>
            ))}
          </div>
          {visibleBooks.length === 0 ? (
            <div className={`${styles.empty} paper-panel`}>
              <p role="status" className={styles.emptyText}>
                <StableText
                  text={copy.nothingInFilter}
                  alternatives={[alternate.nothingInFilter]}
                />
              </p>
            </div>
          ) : (
            <div className={styles.grid} data-testid="library-grid">
              {visibleBooks.map((book) => (
                <LibraryBookCard key={book.id} book={book} locale={locale} />
              ))}
            </div>
          )}
        </>
      )}
      {books?.length === 0 && !error && (
        <div className={`${styles.empty} paper-panel`}>
          <p role="status" className={styles.emptyText}>
            <StableText text={copy.empty} alternatives={[alternate.empty]} />
          </p>
          <Link className="paper-link" href={localizedPath(locale, "books")}>
            <StableText text={copy.find} alternatives={[alternate.find]} />
          </Link>
        </div>
      )}
    </div>
  );
}
