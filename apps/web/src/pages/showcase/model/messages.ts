import type { Locale } from "@shared/config/locale";

const ru = {
  demoCta: "Открыть демо без регистрации",
  title: "Личная библиотека для ваших книг",
  description: "Находите книги, собирайте свою полку, отмечайте прочитанное и ставьте оценки.",
  author: "Алексей Кривчиков · дизайн и full-stack разработка",
  stack: "Стек",
  features: "Возможности",
  searchTitle: "Найти книгу",
  searchDescription: "Поиск по Google Books с резервным каталогом Open Library.",
  shelfTitle: "Собрать полку",
  shelfDescription: "Сохраняйте книги и возвращайтесь к ним в личной библиотеке.",
  trackTitle: "Отмечать прочитанное",
  trackDescription: "Обновляйте статусы и ставьте оценки прочитанным книгам.",
  projectLinks: "О проекте",
};

const en: typeof ru = {
  demoCta: "Open demo without signing up",
  title: "A personal library for your books",
  description: "Find books, build your shelf, track what you’ve read and rate your books.",
  author: "Alexei Krivchikov · design and full-stack development",
  stack: "Stack",
  features: "Features",
  searchTitle: "Find a book",
  searchDescription: "Search Google Books with Open Library as a fallback catalog.",
  shelfTitle: "Build your shelf",
  shelfDescription: "Save books and find them again in your personal library.",
  trackTitle: "Track your reading",
  trackDescription: "Update reading statuses and rate the books you’ve finished.",
  projectLinks: "About the project",
};

export const showcaseMessages = { ru, en } satisfies Record<Locale, typeof ru>;
