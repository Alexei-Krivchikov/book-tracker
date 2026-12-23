import { InvalidCatalogResponseError } from "./catalog-diagnostics";
import type { CatalogBook } from "../types/catalog-book.type";

const OPEN_LIBRARY_COVERS_URL = "https://covers.openlibrary.org/b/id";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function nonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function coverUrl(coverId: unknown): string | undefined {
  const id =
    typeof coverId === "number" && Number.isInteger(coverId) && coverId > 0
      ? String(coverId)
      : typeof coverId === "string" && /^[1-9]\d*$/.test(coverId.trim())
        ? coverId.trim()
        : undefined;

  return id ? `${OPEN_LIBRARY_COVERS_URL}/${id}-M.jpg` : undefined;
}

function publishedDate(year: unknown): string | undefined {
  if (typeof year === "number" && Number.isFinite(year)) {
    return String(year);
  }
  return nonEmptyString(year);
}

function description(value: unknown): string | undefined {
  const text = nonEmptyString(value);
  if (text) return text;
  if (isRecord(value)) return nonEmptyString(value.value);
  return undefined;
}

export function parseOpenLibraryResponse(data: unknown): CatalogBook[] {
  if (!isRecord(data) || !Array.isArray(data.docs)) {
    throw new InvalidCatalogResponseError();
  }

  const books: CatalogBook[] = [];
  const seenIds = new Set<string>();

  for (const doc of data.docs) {
    if (!isRecord(doc)) continue;

    const key = nonEmptyString(doc.key);
    const title = nonEmptyString(doc.title);
    if (!key || !title) continue;

    const externalId = `openlibrary:${key}`;
    if (seenIds.has(externalId)) continue;
    seenIds.add(externalId);

    const authors = Array.isArray(doc.author_name)
      ? doc.author_name.filter(
          (author): author is string =>
            typeof author === "string" && author.trim().length > 0,
        )
      : [];

    const book: CatalogBook = { externalId, title, authors };

    const cover = coverUrl(doc.cover_i);
    if (cover) book.cover = cover;

    const year = publishedDate(doc.first_publish_year);
    if (year) book.publishedDate = year;

    const bookDescription = description(doc.description);
    if (bookDescription) book.description = bookDescription;

    books.push(book);
  }

  return books;
}
