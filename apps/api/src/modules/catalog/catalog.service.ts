import { Injectable, Logger } from "@nestjs/common";
import { ApiProblem } from "../../common/http-errors/api-problem";

import { CatalogError } from "./adapters/book-catalog";
import { GoogleBooksCatalog } from "./adapters/google-books.catalog";
import { OpenLibraryCatalog } from "./adapters/open-library.catalog";
import type { CatalogBook } from "./types/catalog-book.type";

@Injectable()
export class CatalogService {
  private readonly logger = new Logger(CatalogService.name);

  constructor(
    private readonly googleBooksCatalog: GoogleBooksCatalog,
    private readonly openLibraryCatalog: OpenLibraryCatalog,
  ) {}

  async search(query: string): Promise<CatalogBook[]> {
    try {
      return await this.googleBooksCatalog.search(query);
    } catch (error) {
      if (error instanceof CatalogError && error.failureType === "unknown") {
        this.logger.warn(
          "Google Books request failed with an unknown error; trying Open Library",
        );
      }
    }

    try {
      return await this.openLibraryCatalog.search(query);
    } catch {
      throw new ApiProblem("CATALOG_UNAVAILABLE");
    }
  }
}
