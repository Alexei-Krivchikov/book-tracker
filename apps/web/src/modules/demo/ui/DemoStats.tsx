"use client";

import { otherLocale, type Locale } from "@shared/config/locale";
import { formatMessage } from "@shared/i18n/formatMessage";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { useDemoShelf } from "../model/DemoShelfProvider";
import { findBook } from "../model/sample-books";
import { statsMessages } from "../model/stats-messages";
import { favoriteBookId, monthKeys, monthlyBooks, yearSummary } from "../model/stats";
import { BookCover } from "./BookCover";
import { DemoNav } from "./DemoNav";
import styles from "./DemoStats.module.scss";

export function DemoStats({ locale }: { locale: Locale }) {
  const copy = statsMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = statsMessages[alternateLocale];
  const { goal, previewOpen, togglePreview } = useDemoShelf();
  const book = findBook(favoriteBookId);
  const number = new Intl.NumberFormat(locale);
  const alternateNumber = new Intl.NumberFormat(alternateLocale);
  const percent = Math.round((goal.read / goal.target) * 100);
  const remaining = goal.target - goal.read;
  const maxMonth = Math.max(...monthKeys.map((key) => monthlyBooks[key]));

  function monthSummary(formatter: Intl.NumberFormat, messages: typeof copy) {
    const details = monthKeys
      .map((key) =>
        formatMessage(messages.monthItem, {
          month: messages.months[key],
          count: formatter.format(monthlyBooks[key]),
        }),
      )
      .join(", ");
    return formatMessage(messages.monthlySummary, {
      details,
      total: formatter.format(yearSummary.booksRead),
    });
  }

  function progress(formatter: Intl.NumberFormat, messages: typeof copy) {
    return formatMessage(messages.goalProgress, {
      read: formatter.format(goal.read),
      target: formatter.format(goal.target),
    });
  }

  function remainingText(formatter: Intl.NumberFormat, messages: typeof copy) {
    return formatMessage(messages.goalRemaining, { left: formatter.format(remaining) });
  }

  if (!book) return null;

  return (
    <main className={`showcase-width ${styles.stats}`}>
      <DemoNav locale={locale} />
      <header className={styles.heading}>
        <p className="paper-sample">
          <LocalizedText text={copy.sample} alternate={alternate.sample} />
        </p>
        <h1 className="paper-heading">
          <LocalizedText text={copy.stats} alternate={alternate.stats} />
        </h1>
        <p className={`showcase-lead ${styles.lead}`}>
          <LocalizedText text={copy.statsIntro} alternate={alternate.statsIntro} />
        </p>
      </header>

      <div className={styles.grid}>
        <section className={`${styles.panel} paper-panel`} aria-labelledby="stats-goal-title">
          <h2 id="stats-goal-title">
            <LocalizedText text={copy.goalTitle} alternate={alternate.goalTitle} />
          </h2>
          <div className={styles.goalRow}>
            <div
              className={styles.ring}
              role="img"
              aria-label={progress(number, copy)}
              data-testid="goal-ring"
            >
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle className={styles.ringTrack} cx="60" cy="60" r="48" />
                <circle
                  className={styles.ringProgress}
                  cx="60"
                  cy="60"
                  r="48"
                  strokeDasharray="302"
                  strokeDashoffset={302 - (302 * percent) / 100}
                />
              </svg>
              <span className={styles.ringValue}>{`${percent}%`}</span>
            </div>
            <div className={styles.goalCopy}>
              <b>
                <LocalizedText
                  text={progress(number, copy)}
                  alternate={progress(alternateNumber, alternate)}
                />
              </b>
              <span>
                <LocalizedText
                  text={remainingText(number, copy)}
                  alternate={remainingText(alternateNumber, alternate)}
                />
              </span>
            </div>
          </div>
        </section>

        <section className={`${styles.panel} paper-panel`} aria-labelledby="stats-best-title">
          <h2 id="stats-best-title">
            <LocalizedText text={copy.bestBookTitle} alternate={alternate.bestBookTitle} />
          </h2>
          <div className={styles.bestBook} data-testid="best-book">
            <div className={styles.bestCover}>
              <BookCover book={book} locale={locale} />
            </div>
            <div className={styles.bestCopy}>
              <b>{book.title[locale]}</b>
              <span>{book.author[locale]}</span>
              <span
                className={styles.stars}
                role="img"
                aria-label={formatMessage(copy.rating, { rating: String(book.rating ?? 0) })}
              >
                {"★".repeat(book.rating ?? 0)}
              </span>
            </div>
          </div>
        </section>

        <section className={`${styles.panel} paper-panel`} aria-labelledby="stats-monthly-title">
          <h2 id="stats-monthly-title">
            <LocalizedText text={copy.monthlyTitle} alternate={alternate.monthlyTitle} />
          </h2>
          <div
            className={styles.chart}
            role="img"
            aria-label={monthSummary(number, copy)}
            data-testid="monthly-chart"
          >
            {monthKeys.map((key) => {
              const count = monthlyBooks[key];
              return (
                <div
                  key={key}
                  className={styles.monthItem}
                  data-testid="month-bar"
                  data-month={key}
                  data-count={count}
                >
                  <span className={styles.monthValue}>{number.format(count)}</span>
                  <span className={styles.barTrack} aria-hidden="true">
                    <span
                      className={styles.bar}
                      data-testid="month-bar-fill"
                      style={{ height: `${Math.round((count / maxMonth) * 100)}%` }}
                    />
                  </span>
                  <span className={styles.monthLabel}>{copy.months[key]}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className={styles.yearCardSection}>
        <button
          type="button"
          className="paper-button paper-button-primary"
          aria-expanded={previewOpen}
          aria-controls="year-card-preview"
          onClick={togglePreview}
        >
          <LocalizedText
            text={previewOpen ? copy.hideCard : copy.showCard}
            alternate={previewOpen ? alternate.hideCard : alternate.showCard}
          />
        </button>
        {previewOpen && (
          <article
            id="year-card-preview"
            className={styles.yearCard}
            data-testid="year-card"
            aria-label={copy.cardTitle}
          >
            <p className={styles.cardBadge}>{copy.sample}</p>
            <h2>
              <LocalizedText text={copy.cardTitle} alternate={alternate.cardTitle} />
            </h2>
            <p className={styles.cardSubtitle}>
              <LocalizedText text={copy.cardSubtitle} alternate={alternate.cardSubtitle} />
            </p>
            <dl className={styles.cardMetrics}>
              <div>
                <dd>{number.format(yearSummary.booksRead)}</dd>
                <dt>
                  <LocalizedText text={copy.cardBooks} alternate={alternate.cardBooks} />
                </dt>
              </div>
              <div>
                <dd>{number.format(yearSummary.pagesRead)}</dd>
                <dt>
                  <LocalizedText text={copy.cardPages} alternate={alternate.cardPages} />
                </dt>
              </div>
              <div>
                <dd>
                  {new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
                    yearSummary.averageRating,
                  )}
                </dd>
                <dt>
                  <LocalizedText text={copy.cardRating} alternate={alternate.cardRating} />
                </dt>
              </div>
              <div>
                <dd>
                  <LocalizedText
                    text={formatMessage(copy.cardGoalValue, {
                      read: number.format(goal.read),
                      target: number.format(goal.target),
                    })}
                    alternate={formatMessage(alternate.cardGoalValue, {
                      read: alternateNumber.format(goal.read),
                      target: alternateNumber.format(goal.target),
                    })}
                  />
                </dd>
                <dt>
                  <LocalizedText text={copy.cardGoal} alternate={alternate.cardGoal} />
                </dt>
              </div>
            </dl>
            <div className={styles.cardBest}>
              <div className={styles.cardCover}>
                <BookCover book={book} locale={locale} />
              </div>
              <div>
                <b>{book.title[locale]}</b>
                <span>{book.author[locale]}</span>
              </div>
            </div>
          </article>
        )}
      </section>
    </main>
  );
}
