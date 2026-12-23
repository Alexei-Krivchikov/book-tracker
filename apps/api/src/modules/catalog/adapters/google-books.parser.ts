import { InvalidCatalogResponseError } from "./catalog-diagnostics";
import { CatalogBook } from "../types/catalog-book.type";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseGoogleBooksResponse(data: unknown): CatalogBook[] {
  if (
    !isRecord(data) ||
    typeof data.totalItems !== "number" ||
    data.totalItems < 0
  ) {
    throw new InvalidCatalogResponseError();
  }

  const items = data.items;
  if (items === undefined) {
    return [];
  }
  if (!Array.isArray(items)) {
    throw new InvalidCatalogResponseError();
  }

  const books: CatalogBook[] = [];

  for (const item of items) {
    if (!isRecord(item)) continue;

    const id = item.id;
    const volumeInfo = item.volumeInfo;
    if (
      typeof id !== "string" ||
      id.trim().length === 0 ||
      !isRecord(volumeInfo) ||
      typeof volumeInfo.title !== "string" ||
      volumeInfo.title.trim().length === 0
    ) {
      continue;
    }

    const authors = Array.isArray(volumeInfo.authors)
      ? volumeInfo.authors.filter(
          (author): author is string => typeof author === "string",
        )
      : [];
    const imageLinks = isRecord(volumeInfo.imageLinks)
      ? volumeInfo.imageLinks
      : undefined;

    const book: CatalogBook = {
      externalId: id,
      title: volumeInfo.title,
      authors,
    };

    if (typeof volumeInfo.description === "string") {
      book.description = volumeInfo.description;
    }
    if (typeof imageLinks?.thumbnail === "string") {
      book.cover = imageLinks.thumbnail;
    }
    if (typeof volumeInfo.publishedDate === "string") {
      book.publishedDate = volumeInfo.publishedDate;
    }

    books.push(book);
  }

  return books;
}
