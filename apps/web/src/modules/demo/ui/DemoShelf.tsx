"use client";

import { useLayoutEffect, useRef } from "react";

import { otherLocale, type Locale } from "@shared/config/locale";
import { formatMessage } from "@shared/i18n/formatMessage";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { play, prefersReducedMotion } from "../model/animation";
import { bookMessages } from "../model/book-messages";
import { useDemoShelf } from "../model/DemoShelfProvider";
import { findBook, type SampleBook } from "../model/sample-books";
import { searchMessages } from "../model/search-messages";
import { getShelf, shelfFilters } from "../model/shelf";
import { shelfMessages } from "../model/shelf-messages";
import { SampleBookCard } from "./SampleBookCard";
import styles from "./demo.module.scss";

function animateCounts(container: Element | null) {
  if (!container || prefersReducedMotion()) return;
  container.querySelectorAll<HTMLElement>("[data-count-roll]").forEach((element) => {
    const next = element.textContent ?? "";
    const oldValue = document.createElement("span");
    const current = document.createElement("span");
    current.textContent = next;
    oldValue.textContent = String(Number(next) - 1);
    oldValue.setAttribute("aria-hidden", "true");
    oldValue.style.cssText = "position:absolute;inset:0;pointer-events:none";
    element.replaceChildren(current, oldValue);
    const oldAnimation = play(
      oldValue,
      { opacity: [1, 0], transform: ["none", "translateY(-60%)"] },
      230,
    );
    if (oldAnimation) {
      oldAnimation.finished.then(
        () => oldValue.remove(),
        () => oldValue.remove(),
      );
    } else {
      oldValue.remove();
    }
    play(current, { opacity: [0, 1], transform: ["translateY(60%)", "none"] }, 320, 60);
  });
}

export function DemoShelf({ locale }: { locale: Locale }) {
  const copy = shelfMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = shelfMessages[alternateLocale];
  const searchCopy = searchMessages[locale];
  const alternateSearch = searchMessages[alternateLocale];
  const bookCopy = bookMessages[locale];
  const alternateBookCopy = bookMessages[alternateLocale];
  const {
    filter,
    selectFilter,
    books,
    total,
    metrics,
    addedIds,
    justAddedId,
    pendingAddAnimation,
    consumeAddAnimation,
    showScreen,
  } = useDemoShelf();
  const gridRef = useRef<HTMLDivElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const positionsRef = useRef<Map<string, DOMRect> | null>(null);
  const entered = useRef(false);
  const addAnimationDone = useRef(false);
  const number = new Intl.NumberFormat(locale);
  const alternateNumber = new Intl.NumberFormat(alternateLocale);
  const labels = { all: copy.all, ...bookCopy.statuses };
  const alternateLabels = { all: alternate.all, ...alternateBookCopy.statuses };

  const addedBooks = addedIds
    .map((id) => findBook(id))
    .filter((book): book is SampleBook => Boolean(book));
  const plannedTotal = getShelf("planned", addedBooks).total;

  function handleFilter(next: (typeof shelfFilters)[number]) {
    const grid = gridRef.current;
    const positions = new Map<string, DOMRect>();
    grid?.querySelectorAll<HTMLElement>("[data-id]").forEach((card) => {
      if (card.dataset.id) positions.set(card.dataset.id, card.getBoundingClientRect());
    });
    positionsRef.current = positions;
    selectFilter(next);
  }

  useLayoutEffect(() => {
    const positions = positionsRef.current;
    if (!positions) return;
    positionsRef.current = null;
    const grid = gridRef.current;
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll<HTMLElement>("[data-id]"));
    cards.forEach((card, index) => {
      const previous = card.dataset.id ? positions.get(card.dataset.id) : undefined;
      if (previous && previous.width > 0) {
        const now = card.getBoundingClientRect();
        play(
          card,
          [
            {
              transform: `translate(${previous.x - now.x}px, ${previous.y - now.y}px) scale(${previous.width / now.width})`,
              transformOrigin: "0 0",
            },
            { transform: "none", transformOrigin: "0 0" },
          ],
          310,
        );
      } else {
        play(card, { opacity: [0, 1], transform: ["translateY(14px)", "none"] }, 285, index * 35);
      }
    });
  }, [filter]);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll<HTMLElement>("[data-id]"));
    if (pendingAddAnimation !== 0 && !addAnimationDone.current) {
      addAnimationDone.current = true;
      entered.current = true;
      cards.forEach((card, index) => {
        if (card.dataset.id === justAddedId) {
          play(
            card,
            [
              {
                opacity: 0,
                transform: "perspective(850px) rotateY(-46deg) translateY(-18px) scale(.86)",
              },
              {
                opacity: 1,
                transform: "perspective(850px) rotateY(5deg) translateY(-3px) scale(1.025)",
                offset: 0.68,
              },
              { opacity: 1, transform: "none" },
            ],
            560,
            40,
          );
        } else {
          play(card, { opacity: [0, 1], transform: ["translateY(14px)", "none"] }, 285, index * 35);
        }
      });
      animateCounts(grid.closest("main"));
      play(
        noticeRef.current,
        { opacity: [0, 1], transform: ["translateY(-6px)", "none"] },
        280,
        90,
      );
      consumeAddAnimation();
      return;
    }
    if (!entered.current) {
      entered.current = true;
      cards.forEach((card, index) => {
        play(card, { opacity: [0, 1], transform: ["translateY(14px)", "none"] }, 285, index * 35);
      });
    }
  }, [pendingAddAnimation, justAddedId, consumeAddAnimation]);

  return (
    <>
      <div className={styles.row}>
        <h1 className={styles.h1}>
          <LocalizedText text={copy.shelf} alternate={alternate.shelf} />
        </h1>
        <button type="button" className={styles.primary} onClick={() => showScreen("search")}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6" />
          </svg>
          <LocalizedText text={searchCopy.navSearch} alternate={alternateSearch.navSearch} />
        </button>
      </div>
      <p className={styles.subline}>
        <span>
          {copy.sublinePrefix}
          <span className={styles.count} data-count-roll>
            {number.format(plannedTotal)}
          </span>
          {copy.plannedWord}
        </span>
        <span className={styles.sublineAlternate} aria-hidden="true">
          {alternate.sublinePrefix}
          <span>{alternateNumber.format(plannedTotal)}</span>
          {alternate.plannedWord}
        </span>
      </p>
      <div className={styles.metrics} data-testid="shelf-metrics">
        {metrics.map(([metric, value]) => (
          <div key={metric}>
            <b
              className={metric === "onShelf" ? styles.count : undefined}
              data-metric={metric}
              data-count-roll={metric === "onShelf" ? "" : undefined}
            >
              {number.format(value)}
            </b>
            <span>
              <LocalizedText text={copy.metrics[metric]} alternate={alternate.metrics[metric]} />
            </span>
          </div>
        ))}
      </div>
      <div className={styles.filters} role="group" aria-label={copy.filterLabel}>
        {shelfFilters.map((value) => (
          <button
            key={value}
            type="button"
            className={styles.filterButton}
            aria-pressed={filter === value}
            onClick={() => handleFilter(value)}
          >
            <LocalizedText text={labels[value]} alternate={alternateLabels[value]} />
          </button>
        ))}
      </div>
      {addedIds.length > 0 && (
        <div ref={noticeRef} className={styles.notice} role="status" data-testid="demo-notice">
          <LocalizedText text={copy.notice} alternate={alternate.notice} />
        </div>
      )}
      <div className={styles.grid} data-testid="shelf-grid" ref={gridRef}>
        {books.map((book) => (
          <SampleBookCard key={book.id} book={book} locale={locale} />
        ))}
      </div>
      <footer className={styles.footer} role="status" data-testid="demo-footer">
        <LocalizedText
          text={formatMessage(copy.footer, {
            visible: number.format(books.length),
            total: number.format(total),
            status: labels[filter],
          })}
          alternate={formatMessage(alternate.footer, {
            visible: alternateNumber.format(books.length),
            total: alternateNumber.format(total),
            status: alternateLabels[filter],
          })}
        />
      </footer>
    </>
  );
}
