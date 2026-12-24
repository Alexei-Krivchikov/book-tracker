export const UserBookStatus = {
  PLANNED: "planned",
  READING: "reading",
  COMPLETED: "completed",
  DROPPED: "dropped",
} as const;

export type UserBookStatus = (typeof UserBookStatus)[keyof typeof UserBookStatus];

export type NewUserBook = {
  externalId: string;
  title: string;
  authors: string[];
  description?: string | null;
  cover?: string | null;
  status: UserBookStatus;
  rating?: number | null;
};

export type UserBook = {
  id: string;
  externalId?: string | null;
  title: string;
  authors: string[];
  cover?: string | null;
  status: UserBookStatus;
  rating?: number | null;
  description?: string | null;
};
