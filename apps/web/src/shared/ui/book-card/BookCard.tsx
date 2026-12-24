import type { ReactNode } from "react";

import { cn } from "@shared/lib/utils";
import styles from "./BookCard.module.scss";

type Props = {
  cover: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  testId?: string;
  bookId?: string;
};

export function BookCard({ cover, children, footer, className, testId, bookId }: Props) {
  return (
    <article
      data-slot="card"
      data-testid={testId}
      data-book-id={bookId}
      className={cn(styles.card, "paper-panel", className)}
    >
      <div className={styles.cover}>{cover}</div>
      <div className={styles.body}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </article>
  );
}
