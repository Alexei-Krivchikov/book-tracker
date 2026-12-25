import type { ReactNode } from "react";

import { cn } from "@shared/lib/utils";
import styles from "./BookCover.module.scss";

const maxLines = 4;

function coverLines(title: string, limit: number) {
  const lines = title.split(/\s+/).reduce(
    (result, word) => {
      const extended = `${result.at(-1)} ${word}`.trim();
      if (extended.length > limit) result.push(word);
      else result[result.length - 1] = extended;
      return result;
    },
    [""],
  );
  const filled = lines.filter(Boolean);
  if (filled.length <= maxLines) return filled;
  return [...filled.slice(0, maxLines - 1), `${filled[maxLines - 1]}…`];
}

type Props = {
  title: string;
  author: string;
  background: string;
  foreground: string;
  children: ReactNode;
  lineLimit?: number;
  className?: string;
  testId?: string;
  coverId?: string;
};

export function CoverArt({
  title,
  author,
  background,
  foreground,
  children,
  lineLimit = 13,
  className,
  testId = "book-cover",
  coverId,
}: Props) {
  const lines = coverLines(title, lineLimit);
  const longest = Math.max(1, ...lines.map((line) => line.length));
  const titleSize = Math.min(lines.length === 1 ? 32 : 21, Math.floor(180 / (longest * 0.6)));
  const surname = author.split(" ").at(-1)?.toUpperCase() ?? "";
  const authorSize = Math.min(12, Math.floor(170 / (Math.max(1, surname.length) * 0.8)));

  return (
    <svg
      className={cn(styles.cover, className)}
      viewBox="0 0 200 300"
      color={foreground}
      fill="currentColor"
      aria-hidden="true"
      data-cover={coverId}
      data-testid={testId}
    >
      <rect width="200" height="300" fill={background} />
      {children}
      <path stroke="#0003" strokeWidth="9" d="M5 0V300" />
      <path stroke="#ffffff42" d="M11 0V300" />
      <g textAnchor="middle" fontFamily="Georgia" fontWeight="bold">
        {lines.map((line, index) => (
          <text key={index} x="104" y={40 + index * 23} fontSize={titleSize}>
            {line}
          </text>
        ))}
        <text x="104" y="282" fontFamily="Segoe UI" fontSize={authorSize} letterSpacing="1">
          {surname}
        </text>
      </g>
    </svg>
  );
}
