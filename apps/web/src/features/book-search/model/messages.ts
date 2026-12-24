import type { Locale } from "@shared/config/locale";

const ru = {
  title: "Поиск книг",
  description: "Найдите книги по названию и сохраните их в свою библиотеку.",
  field: "Название книги",
  placeholder: "Введите название книги...",
  find: "Найти",
  searching: "Поиск...",
  empty: "Книги не найдены",
  noCover: "Нет обложки",
  author: "Автор",
  add: "В библиотеку",
  adding: "Добавляем...",
  added: "В библиотеке",
};

const en: typeof ru = {
  title: "Find books",
  description: "Search by title and save books to your library.",
  field: "Book title",
  placeholder: "Enter a book title...",
  find: "Search",
  searching: "Searching...",
  empty: "No books found",
  noCover: "No cover",
  author: "Author",
  add: "Add to library",
  adding: "Adding...",
  added: "In library",
};

export const bookSearchMessages = { ru, en } satisfies Record<Locale, typeof ru>;
