import type { Locale } from "@shared/config/locale";

const ru = {
  statuses: { reading: "Читаю", read: "Прочитано", planned: "В планах" },
  rating: "Оценка {rating} из 5",
  readingProgress: "{percent}% · {read} из {total} стр.",
};

const en: typeof ru = {
  statuses: { reading: "Reading", read: "Read", planned: "Want to read" },
  rating: "Rated {rating} out of 5",
  readingProgress: "{percent}% · {read} of {total} pages",
};

export const bookMessages = { ru, en } satisfies Record<Locale, typeof ru>;
