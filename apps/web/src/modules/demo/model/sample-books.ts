import type { Locale } from "@shared/config/locale";

type Translation = Record<Locale, string>;

export type SampleBook = {
  id: string;
  title: Translation;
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
    author: { ru: "Фрэнк Герберт", en: "Frank Herbert" },
    description: {
      ru: "На Арракисе юный Пол Атрейдес оказывается в центре борьбы великих домов.",
      en: "On Arrakis, young Paul Atreides is caught in a struggle between the great houses.",
    },
    status: "read",
    rating: 5,
  },
  {
    id: "master",
    title: { ru: "Мастер и Маргарита", en: "The Master and Margarita" },
    author: { ru: "Михаил Булгаков", en: "Mikhail Bulgakov" },
    description: { ru: "", en: "" },
    status: "read",
    rating: 5,
  },
  {
    id: "picnic",
    title: { ru: "Пикник на обочине", en: "Roadside Picnic" },
    author: { ru: "А. и Б. Стругацкие", en: "Arkady and Boris Strugatsky" },
    description: { ru: "", en: "" },
    status: "reading",
    progress: { pagesRead: 118, totalPages: 184 },
  },
  {
    id: "solitude",
    title: { ru: "Сто лет одиночества", en: "One Hundred Years of Solitude" },
    author: { ru: "Габриэль Гарсиа Маркес", en: "Gabriel García Márquez" },
    description: { ru: "", en: "" },
    status: "planned",
  },
  {
    id: "rose",
    title: { ru: "Имя розы", en: "The Name of the Rose" },
    author: { ru: "Умберто Эко", en: "Umberto Eco" },
    description: { ru: "", en: "" },
    status: "read",
    rating: 4,
  },
  {
    id: "time",
    title: { ru: "Краткая история времени", en: "A Brief History of Time" },
    author: { ru: "Стивен Хокинг", en: "Stephen Hawking" },
    description: { ru: "", en: "" },
    status: "planned",
  },
];

export const messiahBook: SampleBook = {
  id: "messiah",
  title: { ru: "Дюна: Мессия", en: "Dune Messiah" },
  author: { ru: "Фрэнк Герберт", en: "Frank Herbert" },
  description: {
    ru: "Империя Пола держится на пророчестве, а заговоры плетутся ближе, чем кажется.",
    en: "Paul’s empire rests on a prophecy, and his enemies are closer than they seem.",
  },
  status: "planned",
};

export const catalogBooks: readonly SampleBook[] = [...sampleBooks, messiahBook];

const searchOrder = ["dune", "messiah", "master", "picnic", "solitude", "rose", "time"] as const;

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

  return searchOrder.filter((id) => {
    const book = findBook(id);
    if (!book) return false;
    return [book.title.ru, book.title.en, book.author.ru, book.author.en].some((value) =>
      value.toLocaleLowerCase().includes(needle),
    );
  });
}
