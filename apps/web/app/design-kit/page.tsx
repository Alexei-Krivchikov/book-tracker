import type { Metadata } from "next";
import Link from "next/link";

import { sampleBooks } from "@entities/demo-book/model/sample-books";
import { SampleBookCard } from "@entities/demo-book/ui/SampleBookCard";

import { showcasePath } from "@shared/config/locale";

import styles from "./design-kit.module.scss";

export const metadata: Metadata = {
  title: "Design kit",
  robots: { index: false, follow: false },
};

const samples = { light: "Light", dark: "Dark" } as const;

export default function DesignKit() {
  return (
    <main className={`showcase-width ${styles.kit}`} lang="en">
      <h1 className="paper-heading">Book Tracker design kit</h1>
      <div className={styles.grid}>
        {Object.entries(samples).map(([theme, title]) => (
          <section
            key={theme}
            className={`${styles.panel} paper-panel`}
            data-theme={theme}
            aria-labelledby={`kit-${theme}`}
          >
            <h2 id={`kit-${theme}`}>{title}</h2>
            <div className="showcase-actions">
              <button type="button" className="paper-button paper-button-primary">
                Primary action
              </button>
              <button type="button" className="paper-button">
                Secondary action
              </button>
              <button type="button" className="paper-button paper-filter" aria-pressed="true">
                Read
              </button>
            </div>
            <label>
              <span>Book search</span>
              <input type="search" className="paper-field" placeholder="Book title or author" />
            </label>
            <p className="paper-notice">Book saved.</p>
            <progress
              className="paper-progress"
              value={64}
              max={100}
              aria-label="Reading progress"
            />
            <div className={styles.book}>
              <SampleBookCard book={sampleBooks[0]} locale="en" />
            </div>
            <Link href={showcasePath("en", "demo")} className="paper-link">
              View sample shelf
            </Link>
          </section>
        ))}
      </div>
    </main>
  );
}
