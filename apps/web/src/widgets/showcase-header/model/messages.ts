import type { Locale } from "@shared/config/locale";

const ru = {
  language: "Язык",
  login: "Войти",
  theme: "Переключить тему",
};

const en: typeof ru = {
  language: "Language",
  login: "Sign in",
  theme: "Toggle theme",
};

export const headerMessages = { ru, en } satisfies Record<Locale, typeof ru>;
