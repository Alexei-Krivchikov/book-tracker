import type { Locale } from "@shared/config/locale";

const ru = {
  sample: "Демо · образцовые данные",
  shelf: "Моя полка",
  shelfIntro: "Посмотрите, как устроена библиотека, и отфильтруйте книги по статусу.",
  filterLabel: "Фильтр полки",
  all: "Все",
  metrics: {
    onShelf: "На полке",
    readThisYear: "Прочитано в 2026",
    pagesRead: "Страниц прочитано",
    averageRating: "Средняя оценка",
  },
  visibleBooks: "{visible} из {total} книг",
};

const en: typeof ru = {
  sample: "Demo · sample data",
  shelf: "My shelf",
  shelfIntro: "Explore a sample library and filter books by reading status.",
  filterLabel: "Shelf filter",
  all: "All",
  metrics: {
    onShelf: "On the shelf",
    readThisYear: "Read in 2026",
    pagesRead: "Pages read",
    averageRating: "Average rating",
  },
  visibleBooks: "{visible} of {total} books",
};

export const shelfMessages = { ru, en } satisfies Record<Locale, typeof ru>;
