import type { Locale } from "@shared/config/locale";

type Translation = Record<Locale, string>;

export type SampleBook = {
  id: string;
  title: Translation;
  coverTitle: Record<Locale, readonly string[]>;
  author: Translation;
  description: Translation;
  status: "reading" | "read" | "planned";
  rating?: number;
  progress?: { pagesRead: number; totalPages: number };
};

export const sampleBooks: readonly SampleBook[] = [
  {
    id: "dune",
    title: { ru: "Дюна", en: "Dune" },
    coverTitle: { ru: ["Дюна"], en: ["Dune"] },
    author: { ru: "Фрэнк Герберт", en: "Frank Herbert" },
    description: {
      ru: "Первый роман саги о пустынной планете Арракис, где Пол Атрейдес находит своё предназначение.",
      en: "The first novel of the saga set on the desert planet Arrakis, where Paul Atreides finds his destiny.",
    },
    status: "read",
    rating: 5,
  },
  {
    id: "master",
    title: { ru: "Мастер и Маргарита", en: "The Master and Margarita" },
    coverTitle: { ru: ["Мастер и", "Маргарита"], en: ["The Master", "and Margarita"] },
    author: { ru: "Михаил Булгаков", en: "Mikhail Bulgakov" },
    description: {
      ru: "Роман о дьяволе, посетившем Москву 1930-х, и о вечной любви Мастера и Маргариты.",
      en: "A novel about the devil visiting 1930s Moscow and the enduring love of the Master and Margarita.",
    },
    status: "read",
    rating: 5,
  },
  {
    id: "picnic",
    title: { ru: "Пикник на обочине", en: "Roadside Picnic" },
    coverTitle: { ru: ["Пикник", "на обочине"], en: ["Roadside", "Picnic"] },
    author: { ru: "А. и Б. Стругацкие", en: "Arkady and Boris Strugatsky" },
    description: {
      ru: "История о сталкере, который ищет счастье в Зоне, оставленной пришельцами.",
      en: "A story about a stalker seeking happiness in the Zone left behind by visitors.",
    },
    status: "reading",
    progress: { pagesRead: 118, totalPages: 184 },
  },
  {
    id: "solitude",
    title: { ru: "Сто лет одиночества", en: "One Hundred Years of Solitude" },
    coverTitle: { ru: ["Сто лет", "одиночества"], en: ["One Hundred", "Years of Solitude"] },
    author: { ru: "Габриэль Гарсиа Маркес", en: "Gabriel García Márquez" },
    description: {
      ru: "Сага о семье Буэндиа и городе Макондо, где реальность переплетается с мифом.",
      en: "The saga of the Buendía family and the town of Macondo, where reality blends with myth.",
    },
    status: "planned",
  },
  {
    id: "rose",
    title: { ru: "Имя розы", en: "The Name of the Rose" },
    coverTitle: { ru: ["Имя розы"], en: ["The Name of", "the Rose"] },
    author: { ru: "Умберто Эко", en: "Umberto Eco" },
    description: {
      ru: "Средневековый монастырь, загадочная смерть и библиотека, хранящая запретные тайны.",
      en: "A medieval abbey, a mysterious death and a library guarding forbidden secrets.",
    },
    status: "read",
    rating: 4,
  },
  {
    id: "time",
    title: { ru: "Краткая история времени", en: "A Brief History of Time" },
    coverTitle: { ru: ["Краткая", "история времени"], en: ["A Brief History", "of Time"] },
    author: { ru: "Стивен Хокинг", en: "Stephen Hawking" },
    description: {
      ru: "Популярное изложение космологии: от Большого взрыва до чёрных дыр.",
      en: "An accessible introduction to cosmology, from the Big Bang to black holes.",
    },
    status: "planned",
  },
];

export const messiahBook: SampleBook = {
  id: "messiah",
  title: { ru: "Дюна: Мессия", en: "Dune Messiah" },
  coverTitle: { ru: ["Дюна:", "Мессия"], en: ["Dune", "Messiah"] },
  author: { ru: "Фрэнк Герберт", en: "Frank Herbert" },
  description: {
    ru: "Продолжение «Дюны»: Пол Атрейдес принимает власть, которая меняет судьбу Арракиса.",
    en: "The sequel to Dune: Paul Atreides takes power that transforms the fate of Arrakis.",
  },
  status: "planned",
};

export const catalogBooks: readonly SampleBook[] = [...sampleBooks, messiahBook];

export const initialSearchQuery: Record<Locale, string> = {
  ru: "Дюна",
  en: "Dune",
};

export function findBook(id: string) {
  return catalogBooks.find((book) => book.id === id);
}

export function searchCatalog(query: string) {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [];

  return catalogBooks
    .filter((book) =>
      [book.title.ru, book.title.en, book.author.ru, book.author.en].some((value) =>
        value.toLocaleLowerCase().includes(needle),
      ),
    )
    .map((book) => book.id);
}
