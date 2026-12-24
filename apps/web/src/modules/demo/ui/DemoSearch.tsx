"use client";

import { X } from "lucide-react";
import { useEffect } from "react";

import { formatMessage } from "@shared/i18n/formatMessage";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { otherLocale, type Locale } from "@shared/config/locale";
import { useDemoShelf } from "../model/DemoShelfProvider";
import { searchMessages } from "../model/search-messages";
import type { SampleBook } from "../model/sample-books";
import { BookCover } from "./BookCover";
import { DemoNav } from "./DemoNav";
import styles from "./DemoSearch.module.scss";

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
    results,
    addBook,
    isOnShelf,
  } = useDemoShelf();

  useEffect(() => {
    initializeSearch(locale);
  }, [initializeSearch, locale]);

  const loading = searchStatus === "loading";
  const number = new Intl.NumberFormat(locale);
  const alternateNumber = new Intl.NumberFormat(alternateLocale);

  function statusText() {
    if (loading) {
      return (
        <>
          <span className={styles.spinner} aria-hidden="true" data-testid="search-spinner" />
          <LocalizedText text={copy.searching} alternate={alternate.searching} />
        </>
      );
    }
    if (searchStatus !== "ready") return null;
    if (results.length === 0) {
      return <LocalizedText text={copy.empty} alternate={alternate.empty} />;
    }
    return (
      <LocalizedText
        text={formatMessage(copy.found, { count: number.format(results.length) })}
        alternate={formatMessage(alternate.found, {
          count: alternateNumber.format(results.length),
        })}
      />
    );
  }

  return (
    <main className={`showcase-width ${styles.search}`}>
      <DemoNav locale={locale} />
      <header className={styles.heading}>
        <p className="paper-sample">
          <LocalizedText text={copy.sample} alternate={alternate.sample} />
        </p>
        <h1 className="paper-heading">
          <LocalizedText text={copy.search} alternate={alternate.search} />
        </h1>
        <p className={`showcase-lead ${styles.lead}`}>
          <LocalizedText text={copy.searchIntro} alternate={alternate.searchIntro} />
        </p>
      </header>

      <form
        role="search"
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          submitSearch(query);
        }}
      >
        <label className={styles.label} htmlFor="demo-search">
          <LocalizedText text={copy.label} alternate={alternate.label} />
        </label>
        <div className={styles.row}>
          <input
            id="demo-search"
            type="search"
            className={`paper-field ${styles.input}`}
            value={query}
            placeholder={copy.placeholder}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => queryChanged(event.target.value)}
          />
          <button type="submit" className="paper-button paper-button-primary">
            <LocalizedText text={copy.submit} alternate={alternate.submit} />
          </button>
          <button
            type="button"
            className={`paper-button ${styles.clear}`}
            aria-label={copy.clear}
            title={copy.clear}
            disabled={query.length === 0}
            onClick={clearSearch}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className={styles.hint}>
          <LocalizedText text={copy.hint} alternate={alternate.hint} />
        </p>
      </form>

      <div
        className={styles.statusRow}
        role="status"
        aria-live="polite"
        data-testid="search-status"
      >
        {statusText()}
      </div>

      <div
        className={styles.results}
        data-testid="search-results"
        data-loading={loading ? "true" : undefined}
        aria-busy={loading}
      >
        {results.map((book) => (
          <SearchResultCard
            key={book.id}
            book={book}
            locale={locale}
            onShelf={isOnShelf(book.id)}
            onAdd={() => addBook(book.id)}
          />
        ))}
      </div>
    </main>
  );
}

function SearchResultCard({
  book,
  locale,
  onShelf,
  onAdd,
}: {
  book: SampleBook;
  locale: Locale;
  onShelf: boolean;
  onAdd: () => void;
}) {
  const copy = searchMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = searchMessages[alternateLocale];

  return (
    <article className={`${styles.result} paper-panel`} data-book-id={book.id}>
      <div className={styles.cover}>
        <BookCover book={book} locale={locale} />
      </div>
      <div className={styles.body}>
        <div className={styles.description}>
          <div>
            <h2>{book.title[locale]}</h2>
            <p className={styles.author}>{book.author[locale]}</p>
            <p className={styles.desc}>{book.description[locale]}</p>
          </div>
          <div className={styles.alternate} aria-hidden="true">
            <h2>{book.title[alternateLocale]}</h2>
            <p className={styles.author}>{book.author[alternateLocale]}</p>
            <p className={styles.desc}>{book.description[alternateLocale]}</p>
          </div>
        </div>
        <div className={styles.foot}>
          <span className={styles.source}>{copy.source}</span>
          {onShelf ? (
            <span className={styles.onShelf}>
              <LocalizedText text={copy.onShelf} alternate={alternate.onShelf} />
            </span>
          ) : (
            <button type="button" className="paper-button paper-button-primary" onClick={onAdd}>
              <LocalizedText text={copy.add} alternate={alternate.add} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
