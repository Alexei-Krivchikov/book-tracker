import Link from "next/link";

import { sampleBooks } from "@entities/demo-book/model/sample-books";
import { BookCover } from "@entities/demo-book/ui/BookCover";
import { shelfMessages } from "@features/demo-shelf/model/messages";
import { otherLocale, showcasePath, type Locale } from "@shared/config/locale";
import { repositoryUrl, swaggerUrl } from "@shared/config/site";
import { showcaseMessages } from "../model/messages";
import { LocalizedText } from "@shared/i18n/LocalizedText";

import styles from "./ShowcasePage.module.scss";

const stack = ["Next.js", "React", "NestJS", "PostgreSQL", "Prisma", "Auth.js", "Playwright"];

const features = [
  ["searchTitle", "searchDescription"],
  ["shelfTitle", "shelfDescription"],
  ["trackTitle", "trackDescription"],
] as const;

export function ShowcasePage({ locale }: { locale: Locale }) {
  const copy = showcaseMessages[locale];
  const alternateLocale = otherLocale(locale);
  const alternate = showcaseMessages[alternateLocale];
  const shelfCopy = shelfMessages[locale];
  const alternateShelf = shelfMessages[alternateLocale];

  function alignedText(key: keyof typeof copy) {
    return <LocalizedText text={copy[key]} alternate={alternate[key]} />;
  }

  return (
    <main className={`showcase-width ${styles.landing}`}>
      <section className={styles.hero}>
        <div>
          <p className={styles.byline}>{alignedText("author")}</p>
          <h1 className="paper-heading">{alignedText("title")}</h1>
          <p className="showcase-lead">{alignedText("description")}</p>
          <div className={`showcase-actions ${styles.actions}`}>
            <Link href={showcasePath(locale, "demo")} className="paper-button paper-button-primary">
              {alignedText("demoCta")}
            </Link>
            <a href={repositoryUrl} className="paper-button">
              GitHub
            </a>
          </div>
        </div>
        <div className={`${styles.preview} paper-panel`} data-testid="landing-preview">
          <div className={styles.previewHeading}>
            <span>
              <LocalizedText text={shelfCopy.shelf} alternate={alternateShelf.shelf} />
            </span>
            <span className="paper-sample">
              <LocalizedText text={shelfCopy.sample} alternate={alternateShelf.sample} />
            </span>
          </div>
          <div className={styles.previewCovers} aria-hidden="true">
            {sampleBooks.slice(0, 3).map((book) => (
              <BookCover key={book.id} book={book} locale={locale} />
            ))}
          </div>
        </div>
      </section>
      <section className={styles.features} aria-label={copy.features}>
        {features.map(([title, description]) => (
          <article key={title} className="paper-panel">
            <h2>{alignedText(title)}</h2>
            <p>{alignedText(description)}</p>
          </article>
        ))}
      </section>
      <footer className={styles.footer}>
        <section>
          <h2>{copy.stack}</h2>
          <ul>
            {stack.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>
        <nav aria-label={copy.projectLinks}>
          <a href={swaggerUrl} className="paper-link">
            Swagger
          </a>
          <a href={`${repositoryUrl}#readme`} className="paper-link">
            README
          </a>
        </nav>
      </footer>
    </main>
  );
}
