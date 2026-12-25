import { UserBookStatus } from "@entities/user-book/model/models";
import type { Locale } from "@shared/config/locale";

const ru = {
  title: "Моя библиотека",
  description: "Ваши книги, статусы чтения и оценки.",
  loading: "Загрузка библиотеки...",
  empty: "Библиотека пока пустая",
  find: "Найти книгу",
  filterLabel: "Фильтр полки",
  metrics: {
    onShelf: "на полке",
    reading: "читаю",
    completed: "прочитано",
    averageRating: "средняя оценка",
  },
  all: "Все",
  nothingInFilter: "В этом статусе книг нет",
  status: "Статус",
  rating: "Оценка",
  rate: (value: number) => `Оценка ${value} из 5`,
  remove: (title: string) => `Удалить «${title}»`,
  saving: "Сохраняем изменения...",
  statuses: {
    [UserBookStatus.PLANNED]: "Запланировано",
    [UserBookStatus.READING]: "Читаю",
    [UserBookStatus.COMPLETED]: "Прочитано",
    [UserBookStatus.DROPPED]: "Брошено",
  },
};

const en: typeof ru = {
  title: "My library",
  description: "Your books, reading statuses and ratings.",
  loading: "Loading library...",
  empty: "Your library is empty",
  find: "Find a book",
  filterLabel: "Shelf filter",
  metrics: {
    onShelf: "on the shelf",
    reading: "reading",
    completed: "finished",
    averageRating: "average rating",
  },
  all: "All",
  nothingInFilter: "No books with this status",
  status: "Status",
  rating: "Rating",
  rate: (value) => `Rate ${value} out of 5`,
  remove: (title) => `Remove “${title}”`,
  saving: "Saving changes...",
  statuses: {
    [UserBookStatus.PLANNED]: "Planned",
    [UserBookStatus.READING]: "Reading",
    [UserBookStatus.COMPLETED]: "Finished",
    [UserBookStatus.DROPPED]: "Dropped",
  },
};

export const libraryMessages = { ru, en } satisfies Record<Locale, typeof ru>;
