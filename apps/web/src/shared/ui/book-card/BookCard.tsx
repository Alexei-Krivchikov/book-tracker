import type { ReactNode } from "react";

import { cn } from "@shared/lib/utils";
import styles from "./BookCard.module.scss";

type Props = {
  cover: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  footerInside?: boolean;
  className?: string;
  testId?: string;
  bookId?: string;
};

export function BookCard({
  cover,
  children,
  footer,
  footerInside = false,
  className,
  testId,
  bookId,
}: Props) {
  return (
    <article
      data-slot="card"
      data-testid={testId}
      data-book-id={bookId}
      className={cn(styles.card, footerInside && styles.footerInside, className)}
    >
      <div className={styles.cover}>{cover}</div>
      <div className={styles.body}>
        {children}
        {footerInside && footer}
      </div>
      {!footerInside && footer && <div className={styles.footer}>{footer}</div>}
    </article>
  );
}
