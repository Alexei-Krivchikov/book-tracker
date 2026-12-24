import type { Locale } from "@shared/config/locale";

const ru = {
  books: "Поиск",
  library: "Библиотека",
  sections: "Разделы приложения",
  language: "Язык",
  theme: "Переключить тему",
  logout: "Выйти",
};

const en: typeof ru = {
  books: "Search",
  library: "Library",
  sections: "Application sections",
  language: "Language",
  theme: "Toggle theme",
  logout: "Sign out",
};

export const navbarMessages = { ru, en } satisfies Record<Locale, typeof ru>;
