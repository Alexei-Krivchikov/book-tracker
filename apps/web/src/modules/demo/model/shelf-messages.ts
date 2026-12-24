import type { Locale } from "@shared/config/locale";

const ru = {
  sample: "Демо · образцовые данные",
  shelf: "Моя полка",
  filterLabel: "Фильтр полки",
  all: "Все",
  metrics: {
    onShelf: "на полке",
    readThisYear: "прочитано в 2026",
    pagesRead: "страниц прочитано",
    averageRating: "средняя оценка",
  },
  sublinePrefix: "12 прочитано · 2 читаю · ",
  plannedWord: " в планах",
  notice: "✓ «Дюна: Мессия» добавлена в планы",
  footer: "Показано {visible} из {total} · {status}",
};

const en: typeof ru = {
  sample: "Demo · sample data",
  shelf: "My shelf",
  filterLabel: "Shelf filter",
  all: "All",
  metrics: {
    onShelf: "on the shelf",
    readThisYear: "read in 2026",
    pagesRead: "pages read",
    averageRating: "average rating",
  },
  sublinePrefix: "12 read · 2 reading · ",
  plannedWord: " to read",
  notice: "✓ Added Dune Messiah to “Want to read”",
  footer: "Showing {visible} of {total} · {status}",
};

export const shelfMessages = { ru, en } satisfies Record<Locale, typeof ru>;
