import type { CatalogBook } from "../types/catalog-book.type";
import {
  classifyCatalogError,
  type CatalogFailureType,
  type CatalogName,
} from "./catalog-diagnostics";

export interface BookCatalog {
  readonly name: CatalogName;
  search(query: string): Promise<CatalogBook[]>;
}

export class CatalogError extends Error {
  constructor(
    readonly failureType: CatalogFailureType,
    readonly httpStatus?: number,
  ) {
    super("Catalog request failed");
    this.name = "CatalogError";
  }
}

export function toCatalogError(error: unknown): CatalogError {
  if (error instanceof CatalogError) {
    return error;
  }

  const failure = classifyCatalogError(error);
  return new CatalogError(failure.failureType, failure.httpStatus);
}
