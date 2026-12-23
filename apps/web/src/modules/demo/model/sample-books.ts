import type { Locale } from "@shared/config/locale";

type Translation = Record<Locale, string>;

export type SampleBook = {
  id: string;
  title: Translation;
  coverTitle: Record<Locale, readonly string[]>;
  author: Translation;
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
    status: "read",
    rating: 5,
  },
  {
    id: "master",
    title: { ru: "Мастер и Маргарита", en: "The Master and Margarita" },
    coverTitle: { ru: ["Мастер и", "Маргарита"], en: ["The Master", "and Margarita"] },
    author: { ru: "Михаил Булгаков", en: "Mikhail Bulgakov" },
    status: "read",
    rating: 5,
  },
  {
    id: "picnic",
    title: { ru: "Пикник на обочине", en: "Roadside Picnic" },
    coverTitle: { ru: ["Пикник", "на обочине"], en: ["Roadside", "Picnic"] },
    author: { ru: "А. и Б. Стругацкие", en: "Arkady and Boris Strugatsky" },
    status: "reading",
    progress: { pagesRead: 118, totalPages: 184 },
  },
  {
    id: "solitude",
    title: { ru: "Сто лет одиночества", en: "One Hundred Years of Solitude" },
    coverTitle: { ru: ["Сто лет", "одиночества"], en: ["One Hundred", "Years of Solitude"] },
    author: { ru: "Габриэль Гарсиа Маркес", en: "Gabriel García Márquez" },
    status: "planned",
  },
  {
    id: "rose",
    title: { ru: "Имя розы", en: "The Name of the Rose" },
    coverTitle: { ru: ["Имя розы"], en: ["The Name of", "the Rose"] },
    author: { ru: "Умберто Эко", en: "Umberto Eco" },
    status: "read",
    rating: 4,
  },
  {
    id: "time",
    title: { ru: "Краткая история времени", en: "A Brief History of Time" },
    coverTitle: { ru: ["Краткая", "история времени"], en: ["A Brief History", "of Time"] },
    author: { ru: "Стивен Хокинг", en: "Stephen Hawking" },
    status: "planned",
  },
];
