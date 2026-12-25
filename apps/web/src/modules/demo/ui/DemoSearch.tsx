"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { otherLocale, type Locale } from "@shared/config/locale";
import { formatMessage } from "@shared/i18n/formatMessage";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { play } from "../model/animation";
import { useDemoShelf } from "../model/DemoShelfProvider";
import { searchMessages } from "../model/search-messages";
import { BookCover } from "./BookCover";
import styles from "./demo.module.scss";

type SearchCopy = (typeof searchMessages)["ru"];

export function DemoSearch({ locale }: { locale: Locale }) {
  const copy = searchMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = searchMessages[alternateLocale];
  const {
    query,
    queryChanged,
    submitSearch,
    clearSearch,
    initializeSearch,
    searchStatus,
    searched,
    searchCompletedNonce,
    results,
    addBook,
    isOnShelf,
  } = useDemoShelf();
  const resultsRef = useRef<HTMLDivElement>(null);
  const loading = searchStatus === "loading";
  const number = new Intl.NumberFormat(locale);
  const alternateNumber = new Intl.NumberFormat(alternateLocale);

  useEffect(() => {
    initializeSearch(locale);
  }, [initializeSearch, locale]);

  useEffect(() => {
    if (resultsRef.current) resultsRef.current.inert = loading;
  }, [loading]);

  useLayoutEffect(() => {
    if (searchCompletedNonce === 0) return;
    play(resultsRef.current, { opacity: [0.48, 1], transform: ["translateY(4px)", "none"] }, 210);
  }, [searchCompletedNonce]);

  function statusFor(formatter: Intl.NumberFormat, messages: SearchCopy, count: number) {
    if (loading) return messages.searching;
    if (searched) return formatMessage(messages.results, { count: formatter.format(count) });
    return messages.hint;
  }

  return (
    <>
      <h1 className="paper-title">
        <LocalizedText text={copy.search} alternate={alternate.search} />
      </h1>
      <form
        className={styles.form}
        aria-busy={loading}
        onSubmit={(event) => {
          event.preventDefault();
          submitSearch(query);
        }}
      >
        <div className={styles.inputWrap}>
          <input
            type="search"
            className={styles.input}
            aria-label={copy.field}
            value={query}
            onChange={(event) => queryChanged(event.target.value)}
          />
          {query.length > 0 && (
            <button
              type="button"
              className={styles.clearButton}
              aria-label={copy.clear}
              onClick={clearSearch}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          )}
        </div>
        <button type="submit" className={styles.primary} aria-label={copy.submit}>
          <span className={styles.submitLabel}>
            <LocalizedText text={copy.submit} alternate={alternate.submit} />
          </span>
        </button>
      </form>
      <p role="status" className={styles.sub} data-testid="search-status">
        <LocalizedText
          text={statusFor(number, copy, results.length)}
          alternate={statusFor(alternateNumber, alternate, results.length)}
        />
      </p>
      <div
        ref={resultsRef}
        className={styles.results}
        data-testid="search-results"
        aria-busy={loading ? "true" : undefined}
      >
        {searched && results.length === 0 && (
          <span className={styles.noMatches}>
            <LocalizedText text={copy.noMatches} alternate={alternate.noMatches} />
          </span>
        )}
        {results.map((book) => {
          const onShelf = isOnShelf(book.id);
          const hasDescription = Boolean(book.description[locale]);
          return (
            <article key={book.id} className={styles.result} data-id={book.id}>
              <BookCover book={book} locale={locale} />
              <div>
                <h3 className={styles.resultTitle}>
                  <LocalizedText
                    text={book.title[locale]}
                    alternate={book.title[alternateLocale]}
                  />
                </h3>
                <p className={styles.resultAuthor}>
                  <LocalizedText
                    text={book.author[locale]}
                    alternate={book.author[alternateLocale]}
                  />
                </p>
                {hasDescription && (
                  <p className={styles.resultText}>
                    <LocalizedText
                      text={book.description[locale]}
                      alternate={book.description[alternateLocale]}
                    />
                  </p>
                )}
                {onShelf ? (
                  <div className={styles.resultOk}>
                    <LocalizedText text={copy.onShelf} alternate={alternate.onShelf} />
                  </div>
                ) : (
                  <div className={styles.resultAction}>
                    <button
                      type="button"
                      className={styles.primary}
                      onClick={() => addBook(book.id)}
                    >
                      <LocalizedText text={copy.add} alternate={alternate.add} />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
