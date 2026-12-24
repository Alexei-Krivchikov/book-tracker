import type { Locale } from "@shared/config/locale";

const ru = {
  sample: "Демо · образцовые данные",
  navShelf: "Полка",
  navSearch: "Найти книгу",
  navStats: "Статистика",
  language: "Язык",
  theme: "Переключить тему",
  login: "Войти",
  search: "Найти книгу",
  field: "Название или автор",
  submit: "Найти",
  clear: "Очистить",
  searching: "Ищем книги…",
  results: "Найдено книг · {count}",
  hint: "Поиск по семи образцовым книгам",
  noMatches: "Совпадений нет. Попробуйте «Дюна».",
  add: "＋ На полку",
  onShelf: "✓ Уже на полке",
};

const en: typeof ru = {
  sample: "Demo · sample data",
  navShelf: "Shelf",
  navSearch: "Find a book",
  navStats: "Stats",
  language: "Language",
  theme: "Toggle theme",
  login: "Sign in",
  search: "Find a book",
  field: "Title or author",
  submit: "Search",
  clear: "Clear",
  searching: "Searching…",
  results: "Results · {count}",
  hint: "Search the seven sample books",
  noMatches: "No matches. Try “Dune”.",
  add: "＋ Add to shelf",
  onShelf: "✓ On your shelf",
};

export const searchMessages = { ru, en } satisfies Record<Locale, typeof ru>;
