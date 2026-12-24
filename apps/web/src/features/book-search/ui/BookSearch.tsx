"use client";

import { errorMessage, retryMessage } from "@shared/api/error-messages";
import { defaultLocale, otherLocale, type Locale } from "@shared/config/locale";
import { BookCard } from "@shared/ui/book-card/BookCard";
import { BookCover } from "@shared/ui/book-cover/BookCover";
import { StableText } from "@shared/ui/stable-text/StableText";
import { AddToLibraryButton } from "@features/book-search/ui/AddToLibraryButton";
import { useSearchDraft } from "../model/SearchDraftProvider";
import { bookSearchMessages } from "../model/messages";
import styles from "./BookSearch.module.scss";

export const BookSearch = ({ locale = defaultLocale }: { locale?: Locale }) => {
  const { query, setQuery, submittedQuery, setSubmittedQuery, search } = useSearchDraft();
  const copy = bookSearchMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = bookSearchMessages[alternateLocale];

  const { data: books = [], error, isFetching, isSuccess, refetch } = search;

  const hasSubmittedQuery = submittedQuery.length > 0;
  const isSearching = hasSubmittedQuery && isFetching;
  const isFailure = hasSubmittedQuery && !isSearching && Boolean(error);
  const isSuccessful = hasSubmittedQuery && !isSearching && !error && isSuccess;
  const showEmpty = isSuccessful && books.length === 0;
  const showResults = isSuccessful && books.length > 0;
  const buttonLabels = [copy.find, copy.searching, alternate.find, alternate.searching];

  const handleSearch = () => {
    if (!query.trim() || isSearching) return;

    if (query === submittedQuery) {
      if (!isFetching) void refetch();
      return;
    }

    setSubmittedQuery(query);
  };

  const handleRetry = () => {
    if (!submittedQuery || isFetching) return;
    void refetch();
  };

  return (
    <div className={styles.search}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          handleSearch();
        }}
      >
        <input
          className={`paper-field ${styles.input}`}
          aria-label={copy.field}
          placeholder={copy.placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <button
          type="submit"
          className={`paper-button paper-button-primary ${styles.submit}`}
          disabled={isSearching}
        >
          {isSearching && <span className={styles.spinner} aria-hidden="true" />}
          <StableText text={isSearching ? copy.searching : copy.find} alternatives={buttonLabels} />
        </button>
      </form>

      <span className="sr-only" role="status">
        {isSearching && copy.searching}
      </span>

      {isFailure && (
        <div className={`${styles.error} paper-panel`}>
          <p role="alert" className={styles.errorText}>
            <StableText
              text={errorMessage(error, locale)}
              alternatives={[errorMessage(error, alternateLocale)]}
            />
          </p>
          <button type="button" className="paper-button" onClick={handleRetry}>
            <StableText
              text={retryMessage(locale)}
              alternatives={[retryMessage(alternateLocale)]}
            />
          </button>
        </div>
      )}

      {showEmpty && (
        <p role="status" className={`${styles.empty} paper-panel`}>
          <StableText text={copy.empty} alternatives={[alternate.empty]} />
        </p>
      )}

      {showResults && (
        <div className={styles.results} data-testid="search-results">
          {books.map((book) => (
            <BookCard
              key={book.externalId}
              testId="search-result-card"
              bookId={book.externalId}
              footerInside
              className={styles.resultCard}
              cover={
                <BookCover
                  cover={book.cover}
                  placeholder={copy.noCover}
                  placeholderAlternate={alternate.noCover}
                  sizes="(min-width: 640px) 260px, 92px"
                />
              }
              footer={<AddToLibraryButton book={book} locale={locale} />}
            >
              <h2 className={styles.title}>{book.title}</h2>
              {book.authors.length > 0 && (
                <p className={styles.author}>
                  <StableText
                    text={`${copy.author}: ${book.authors.join(", ")}`}
                    alternatives={[`${alternate.author}: ${book.authors.join(", ")}`]}
                  />
                </p>
              )}
              {book.description && <p className={styles.description}>{book.description}</p>}
            </BookCard>
          ))}
        </div>
      )}
    </div>
  );
};
