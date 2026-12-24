"use client";

import { useLayoutEffect, useRef } from "react";

import { otherLocale, type Locale } from "@shared/config/locale";
import { formatMessage } from "@shared/i18n/formatMessage";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { play } from "../model/animation";
import { bookMessages } from "../model/book-messages";
import { useDemoShelf } from "../model/DemoShelfProvider";
import { findBook } from "../model/sample-books";
import {
  favoriteBookId,
  genreCounts,
  genreKeys,
  monthKeys,
  monthlyBooks,
  yearSummary,
} from "../model/stats";
import { statsMessages } from "../model/stats-messages";
import { BookCover } from "./BookCover";
import styles from "./demo.module.scss";

function Track({ value }: { value: number }) {
  return (
    <div className={styles.track}>
      <div data-testid="stats-track-fill" style={{ width: `${value}%` }} />
    </div>
  );
}

export function DemoStats({ locale }: { locale: Locale }) {
  const copy = statsMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = statsMessages[alternateLocale];
  const bookCopy = bookMessages[locale];
  const { previewOpen, togglePreview } = useDemoShelf();
  const rootRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const book = findBook(favoriteBookId);
  const number = new Intl.NumberFormat(locale);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const main = root.closest("main");
    if (mounted.current) {
      play(main, { opacity: [0.4, 1], transform: ["translateY(8px)", "none"] }, 240);
    } else {
      mounted.current = true;
    }
    if (previewOpen) {
      const card = root.querySelector<HTMLElement>('[data-testid="year-card"]');
      play(
        card,
        [
          {
            transform: "perspective(1100px) rotateY(-65deg) scale(.88)",
            transformOrigin: "left center",
            opacity: 0,
          },
          { transform: "none", transformOrigin: "left center", opacity: 1 },
        ],
        590,
      );
      play(
        card?.querySelector('[data-testid="book-cover"]'),
        { opacity: [0, 1], transform: ["translateY(12px)", "none"] },
        310,
        180,
      );
    } else {
      root
        .querySelectorAll('[data-testid="month-bar-fill"]')
        .forEach((bar, index) =>
          play(
            bar,
            { transformOrigin: ["bottom", "bottom"], transform: ["scaleY(0)", "none"] },
            370,
            index * 20,
          ),
        );
      root
        .querySelectorAll('[data-testid="stats-track-fill"]')
        .forEach((track, index) =>
          play(
            track,
            { transformOrigin: ["left", "left"], transform: ["scaleX(0)", "none"] },
            450,
            index * 30,
          ),
        );
    }
  }, [previewOpen]);

  if (!book) return null;

  return (
    <div ref={rootRef}>
      <div className={styles.row}>
        <h1 className="paper-title">
          <LocalizedText text={copy.title} alternate={alternate.title} />
        </h1>
        <button type="button" className={styles.primary} onClick={togglePreview}>
          <LocalizedText
            text={previewOpen ? copy.backButton : copy.previewButton}
            alternate={previewOpen ? alternate.backButton : alternate.previewButton}
          />
        </button>
      </div>
      {previewOpen ? (
        <>
          <section className={styles.year} data-testid="year-card" aria-label={copy.yearTitle}>
            <div className={styles.yearBrand}>{copy.yearBrand}</div>
            <h2>
              <LocalizedText text={copy.yearTitle} alternate={alternate.yearTitle} />
            </h2>
            <b>{number.format(yearSummary.booksRead)}</b> {copy.yearBooks} ·{" "}
            <b>{new Intl.NumberFormat(locale).format(yearSummary.pagesRead)}</b> {copy.yearPages}
            <p>{copy.yearSummary}</p>
            <BookCover book={book} locale={locale} />
            <div>{copy.yearBookOfYear}</div>
            <h3 className={styles.h3}>
              <LocalizedText text={book.title[locale]} alternate={book.title[alternateLocale]} />
            </h3>
            <span
              className={styles.stars}
              role="img"
              aria-label={formatMessage(bookCopy.rating, { rating: String(book.rating ?? 0) })}
            >
              {"★".repeat(book.rating ?? 0)}
            </span>
          </section>
          <p className={styles.previewNote}>
            <LocalizedText text={copy.previewOnly} alternate={alternate.previewOnly} />
          </p>
        </>
      ) : (
        <div className={styles.stats} data-testid="stats-grid">
          <article>
            <h2 className={styles.h2}>
              <LocalizedText text={copy.goalTitle} alternate={alternate.goalTitle} />
            </h2>
            <b>
              <LocalizedText text={copy.goalValue} alternate={alternate.goalValue} />
            </b>
            <Track value={60} />
            <p className={styles.sub}>
              <LocalizedText text={copy.goalRemaining} alternate={alternate.goalRemaining} />
            </p>
          </article>
          <article>
            <div className={styles.row}>
              <BookCover book={book} locale={locale} />
              <div>
                <h2 className={styles.h2}>
                  <LocalizedText text={copy.bookOfYear} alternate={alternate.bookOfYear} />
                </h2>
                <h3 className={styles.h3}>
                  <LocalizedText
                    text={book.title[locale]}
                    alternate={book.title[alternateLocale]}
                  />
                </h3>
                <p className={styles.sub}>
                  <LocalizedText
                    text={book.author[locale]}
                    alternate={book.author[alternateLocale]}
                  />
                </p>
                <span
                  className={styles.stars}
                  role="img"
                  aria-label={formatMessage(bookCopy.rating, { rating: String(book.rating ?? 0) })}
                >
                  {"★".repeat(book.rating ?? 0)}
                </span>
              </div>
            </div>
          </article>
          <article>
            <h2 className={styles.h2}>
              <LocalizedText text={copy.monthsTitle} alternate={alternate.monthsTitle} />
            </h2>
            <div className={styles.bars}>
              {monthKeys.map((key) => {
                const count = monthlyBooks[key];
                return (
                  <div key={key} data-testid="month-bar" data-month={key} data-count={count}>
                    {number.format(count)}
                    <i
                      data-testid="month-bar-fill"
                      style={{ height: `${count * 38}px` }}
                      aria-hidden="true"
                    />
                    <span data-testid="month-label">{copy.months[key]}</span>
                  </div>
                );
              })}
            </div>
          </article>
          <article>
            <h2 className={styles.h2}>
              <LocalizedText text={copy.genresTitle} alternate={alternate.genresTitle} />
            </h2>
            {genreKeys.map((key) => (
              <div key={key} className={styles.genre}>
                <LocalizedText text={copy.genres[key]} alternate={alternate.genres[key]} />
                <Track value={genreCounts[key] * 20} />
                <b>{genreCounts[key]}</b>
              </div>
            ))}
          </article>
        </div>
      )}
    </div>
  );
}
