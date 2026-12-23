export const CATALOG_TIMEOUTS = Symbol("CATALOG_TIMEOUTS");

export interface CatalogTimeouts {
  googleBooksMs: number;
  openLibraryMs: number;
}

export const DEFAULT_CATALOG_TIMEOUTS: CatalogTimeouts = {
  googleBooksMs: 5_000,
  openLibraryMs: 8_000,
};
