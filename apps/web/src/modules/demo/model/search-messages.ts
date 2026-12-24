import type { Locale } from "@shared/config/locale";

const ru = {
  sample: "Демо · образцовые данные",
  navLabel: "Разделы демо",
  navShelf: "Полка",
  navSearch: "Поиск",
  navStats: "Статистика",
  search: "Поиск книг",
  searchIntro: "Найдите книгу в образцовом каталоге и добавьте её на демо-полку.",
  label: "Название книги или автор",
  placeholder: "Например, Дюна или Герберт",
  submit: "Найти",
  clear: "Очистить",
  searching: "Ищем книги…",
  found: "Найдено книг: {count}",
  empty: "Ничего не найдено. Попробуйте другое название или автора.",
  hint: "Образцовый каталог: ответ имитируется в браузере, без запроса к API.",
  add: "Добавить на полку",
  onShelf: "На полке",
  source: "Google Books",
};

const en: typeof ru = {
  sample: "Demo · sample data",
  navLabel: "Demo sections",
  navShelf: "Shelf",
  navSearch: "Search",
  navStats: "Stats",
  search: "Search books",
  searchIntro: "Find a book in the sample catalog and add it to the demo shelf.",
  label: "Book title or author",
  placeholder: "For example, Dune or Herbert",
  submit: "Search",
  clear: "Clear",
  searching: "Searching…",
  found: "Books found: {count}",
  empty: "Nothing found. Try another title or author.",
  hint: "Sample catalog: the response is simulated in your browser, with no API request.",
  add: "Add to shelf",
  onShelf: "On the shelf",
  source: "Google Books",
};

export const searchMessages = { ru, en } satisfies Record<Locale, typeof ru>;
