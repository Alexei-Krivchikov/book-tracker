import type { ReactNode } from "react";
import type { Locale } from "@shared/config/locale";
import type { SampleBook } from "../model/sample-books";
import styles from "./demo.module.scss";

const artwork: Record<string, ReactNode> = {
  dune: (
    <>
      <circle cx="125" cy="150" r="52" />
      <path fill="#ed873a" d="M0 130Q60 208 200 171V300H0" />
      <path fill="#742c20" d="M0 220Q90 211 200 155V300H0" />
      <path fill="#391f20" d="M0 193Q95 252 200 220V300H0" />
    </>
  ),
  master: (
    <>
      <circle cx="100" cy="153" r="65" />
      <path
        fill="#121219"
        d="M0 240L46 206 42 129 77 163Q100 154 123 163L160 129 152 206 200 240V300H0Z"
      />
      <path d="M63 187l26 7q-20 9-26-7M137 187l-26 7q20 9 26-7" />
    </>
  ),
  picnic: (
    <>
      <circle cx="100" cy="145" r="52" />
      {Array.from({ length: 10 }, (_, row) => (
        <path
          key={row}
          fill="#54947b"
          d={`M0 ${165 + row * 9}q70 -45 200 4v45H0`}
          stroke="#154437"
        />
      ))}
      <path
        fill="#0c332d"
        d="M0 125l30 55-16-2 22 32 22-69 27 68-15-6 15 27 86-27 21-80 8 40v137H0Z"
      />
      <path d="M45 265l98-62-75 62" />
    </>
  ),
  solitude: (
    <>
      {Array.from({ length: 14 }, (_, petal) => (
        <ellipse
          key={petal}
          cx="100"
          cy="126"
          rx="8"
          ry="38"
          transform={`rotate(${petal * 26} 100 179)`}
        />
      ))}
      <circle cx="100" cy="179" r="23" fill="#b63d27" />
    </>
  ),
  rose: (
    <>
      {Array.from({ length: 12 }, (_, petal) => (
        <ellipse
          key={petal}
          cx="100"
          cy="145"
          rx="23"
          ry="42"
          transform={`rotate(${petal * 30} 100 177)`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      ))}
      <circle cx="100" cy="177" r="19" />
    </>
  ),
  time: (
    <>
      {Array.from({ length: 17 }, (_, orbit) => (
        <ellipse
          key={orbit}
          cx="100"
          cy="170"
          rx="84"
          ry={10 + orbit}
          transform={`rotate(${orbit * 10} 100 170)`}
          fill="none"
          stroke="currentColor"
        />
      ))}
      <circle cx="100" cy="170" r="24" fill="#0e1b31" />
      <circle cx="167" cy="126" r="9" />
    </>
  ),
  messiah: (
    <>
      <circle cx="100" cy="151" r="57" />
      <circle cx="100" cy="151" r="49" fill="#3c2125" />
      <path fill="#c26636" d="M0 165L200 237V300H0" />
      <path fill="#462327" d="M0 247L200 165V300H0" />
    </>
  ),
};

const palettes: Record<string, [string, string]> = {
  dune: ["#bc4824", "#ffdc91"],
  master: ["#202330", "#f2ca89"],
  picnic: ["#1d5147", "#d6e8aa"],
  solitude: ["#e5ad40", "#26372c"],
  rose: ["#752839", "#ffdda4"],
  time: ["#203c60", "#ddedf8"],
  messiah: ["#793926", "#ffd18a"],
};

function coverLines(title: string, id: string) {
  const limit = id === "messiah" ? 8 : 13;
  return title.split(" ").reduce(
    (lines, word) => {
      if (`${lines.at(-1)} ${word}`.trim().length > limit) lines.push(word);
      else lines[lines.length - 1] = `${lines.at(-1)} ${word}`.trim();
      return lines;
    },
    [""],
  );
}

export function BookCover({ book, locale }: { book: SampleBook; locale: Locale }) {
  const [background, foreground] = palettes[book.id] ?? ["#752839", "#ffdda4"];
  const lines = coverLines(book.title[locale], book.id);
  const author = book.author[locale].split(" ").at(-1)?.toUpperCase() ?? "";

  return (
    <svg
      className={styles.cover}
      viewBox="0 0 200 300"
      color={foreground}
      fill="currentColor"
      aria-hidden="true"
      data-cover={book.id}
      data-testid="book-cover"
    >
      <rect width="200" height="300" fill={background} />
      {artwork[book.id]}
      <path stroke="#0003" strokeWidth="9" d="M5 0V300" />
      <path stroke="#ffffff42" d="M11 0V300" />
      <g textAnchor="middle" fontFamily="Georgia" fontWeight="bold">
        {lines.map((line, index) => (
          <text key={line} x="104" y={40 + index * 23} fontSize={lines.length === 1 ? 32 : 21}>
            {line}
          </text>
        ))}
        <text x="104" y="282" fontFamily="Segoe UI" fontSize="12" letterSpacing="1">
          {author}
        </text>
      </g>
    </svg>
  );
}
