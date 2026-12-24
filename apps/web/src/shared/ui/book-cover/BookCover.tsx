import { BookOpen } from "lucide-react";
import Image from "next/image";

import { cn } from "@shared/lib/utils";
import { StableText } from "@shared/ui/stable-text/StableText";
import styles from "./BookCover.module.scss";

type Props = {
  cover?: string | null;
  placeholder: string;
  placeholderAlternate: string;
  sizes?: string;
  className?: string;
};

export function BookCover({
  cover,
  placeholder,
  placeholderAlternate,
  sizes = "(min-width: 900px) 260px, (min-width: 640px) 40vw, 92px",
  className,
}: Props) {
  if (cover) {
    return (
      <div className={cn(styles.cover, styles.image, className)} data-testid="book-cover">
        <Image src={cover} alt="" fill className="object-cover" sizes={sizes} />
      </div>
    );
  }

  return (
    <div
      className={cn(styles.cover, styles.placeholder, className)}
      data-testid="book-cover-placeholder"
    >
      <BookOpen size={22} aria-hidden="true" />
      <span className={styles.noCover}>
        <StableText text={placeholder} alternatives={[placeholderAlternate]} />
      </span>
    </div>
  );
}
