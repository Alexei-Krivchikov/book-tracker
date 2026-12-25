import Image from "next/image";
import type { ReactNode } from "react";

import { cn } from "@shared/lib/utils";
import { CoverArt } from "./CoverArt";
import styles from "./BookCover.module.scss";

const palettes = [
  ["#bc4824", "#ffdc91"],
  ["#202330", "#f2ca89"],
  ["#1d5147", "#d6e8aa"],
  ["#e5ad40", "#26372c"],
  ["#752839", "#ffdda4"],
  ["#203c60", "#ddedf8"],
] as const;

const motifs: ReactNode[] = [
  <>
    <circle cx="125" cy="180" r="42" />
    <path fill="#0003" d="M0 200Q70 250 200 215V300H0" />
    <path fill="#0004" d="M0 245Q90 215 200 250V300H0" />
  </>,
  <>
    {Array.from({ length: 12 }, (_, petal) => (
      <ellipse
        key={petal}
        cx="100"
        cy="163"
        rx="18"
        ry="34"
        transform={`rotate(${petal * 30} 100 190)`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    ))}
    <circle cx="100" cy="190" r="14" />
  </>,
  <>
    {Array.from({ length: 5 }, (_, ring) => (
      <circle
        key={ring}
        cx="100"
        cy="190"
        r={16 + ring * 11}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    ))}
    <circle cx="100" cy="190" r="8" />
  </>,
];

function hash(text: string) {
  return Array.from(text).reduce(
    (value, character) => (value * 31 + character.codePointAt(0)!) >>> 0,
    7,
  );
}

type Props = {
  cover?: string | null;
  title: string;
  authors: readonly string[];
  sizes: string;
};

export function BookCover({ cover, title, authors, sizes }: Props) {
  if (cover) {
    return (
      <div className={cn(styles.cover, styles.image)} data-testid="book-cover">
        <Image src={cover} alt="" fill className="object-cover" sizes={sizes} />
      </div>
    );
  }

  const seed = hash(title);
  const [background, foreground] = palettes[seed % palettes.length];

  return (
    <CoverArt
      title={title}
      author={authors[0] ?? ""}
      background={background}
      foreground={foreground}
      testId="generated-book-cover"
    >
      {motifs[Math.floor(seed / palettes.length) % motifs.length]}
    </CoverArt>
  );
}
