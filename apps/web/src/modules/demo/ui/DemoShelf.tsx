"use client";

import { bookMessages } from "../model/book-messages";
import { SampleBookCard } from "./SampleBookCard";
import { otherLocale, type Locale } from "@shared/config/locale";
import { shelfMessages } from "../model/shelf-messages";
import { formatMessage } from "@shared/i18n/formatMessage";
import { LocalizedText } from "@shared/i18n/LocalizedText";

import { useDemoShelf } from "../model/DemoShelfProvider";
import { shelfFilters } from "../model/shelf";
import { DemoNav } from "./DemoNav";
import styles from "./DemoShelf.module.scss";

export function DemoShelf({ locale }: { locale: Locale }) {
  const copy = shelfMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = shelfMessages[alternateLocale];
  const labels = { all: copy.all, ...bookMessages[locale].statuses };
  const alternateLabels = { all: alternate.all, ...bookMessages[alternateLocale].statuses };
  const { filter, selectFilter, books, total, metrics, justAddedId } = useDemoShelf();
  const number = new Intl.NumberFormat(locale);

  function formatCount(template: string, formatter: Intl.NumberFormat) {
    return formatMessage(template, {
      visible: formatter.format(books.length),
      total: formatter.format(total),
    });
  }

  return (
    <main className={`showcase-width ${styles.shelf}`}>
      <DemoNav locale={locale} />
      <header className={styles.heading}>
        <p className="paper-sample">
          <LocalizedText text={copy.sample} alternate={alternate.sample} />
        </p>
        <h1 className="paper-heading">
          <LocalizedText text={copy.shelf} alternate={alternate.shelf} />
        </h1>
        <p className={`showcase-lead ${styles.lead}`}>
          <LocalizedText text={copy.shelfIntro} alternate={alternate.shelfIntro} />
        </p>
      </header>
      <dl className={`${styles.metrics} paper-panel`} data-testid="shelf-metrics">
        {metrics.map(([metric, value]) => (
          <div key={metric}>
            <dt>
              <LocalizedText text={copy.metrics[metric]} alternate={alternate.metrics[metric]} />
            </dt>
            <dd
              className={styles.metricValue}
              data-updated={justAddedId ? "true" : undefined}
              data-metric={metric}
            >
              {number.format(value)}
            </dd>
          </div>
        ))}
      </dl>
      <div className={styles.filters} role="group" aria-label={copy.filterLabel}>
        {shelfFilters.map((value) => (
          <button
            key={value}
            type="button"
            className="paper-button paper-filter"
            aria-pressed={filter === value}
            onClick={() => selectFilter(value)}
          >
            <LocalizedText text={labels[value]} alternate={alternateLabels[value]} />
          </button>
        ))}
      </div>
      <div className={styles.grid} data-testid="shelf-grid">
        {books.map((book) => (
          <SampleBookCard
            key={book.id}
            book={book}
            locale={locale}
            justAdded={book.id === justAddedId}
          />
        ))}
      </div>
      <p className={styles.count} role="status">
        <LocalizedText
          text={formatCount(copy.visibleBooks, number)}
          alternate={formatCount(alternate.visibleBooks, new Intl.NumberFormat(alternateLocale))}
        />
      </p>
    </main>
  );
}
