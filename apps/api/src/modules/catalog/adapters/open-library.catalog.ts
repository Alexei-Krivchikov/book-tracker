import { HttpService } from "@nestjs/axios";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";
import { BookCatalog, toCatalogError } from "./book-catalog";
import {
  type CatalogAttemptLog,
  formatCatalogAttempt,
} from "./catalog-diagnostics";
import { CATALOG_TIMEOUTS } from "../catalog-timeouts";
import type { CatalogTimeouts } from "../catalog-timeouts";
import { parseOpenLibraryResponse } from "./open-library.parser";
import type { CatalogBook } from "../types/catalog-book.type";

const OPEN_LIBRARY_SEARCH_URL = "https://openlibrary.org/search.json";
const OPEN_LIBRARY_SEARCH_FIELDS =
  "key,title,author_name,cover_i,first_publish_year,description";

export const OPEN_LIBRARY_USER_AGENT =
  "BookTracker/1.0 (+https://github.com/Alexei-Krivchikov/book-tracker)";

@Injectable()
export class OpenLibraryCatalog implements BookCatalog {
  readonly name = "open_library" as const;
  private readonly logger = new Logger(OpenLibraryCatalog.name);

  constructor(
    private readonly httpService: HttpService,
    @Inject(CATALOG_TIMEOUTS)
    private readonly timeouts: CatalogTimeouts,
  ) {}

  async search(query: string): Promise<CatalogBook[]> {
    const startedAt = Date.now();

    try {
      const response = await firstValueFrom(
        this.httpService.get<unknown>(OPEN_LIBRARY_SEARCH_URL, {
          params: {
            q: query,
            lang: "ru",
            limit: 10,
            fields: OPEN_LIBRARY_SEARCH_FIELDS,
          },
          headers: { "User-Agent": OPEN_LIBRARY_USER_AGENT },
          timeout: this.timeouts.openLibraryMs,
        }),
      );

      const books = parseOpenLibraryResponse(response.data);
      this.logAttempt({
        catalog: this.name,
        outcome: "success",
        httpStatus: response.status,
        durationMs: Date.now() - startedAt,
        resultCount: books.length,
      });

      return books;
    } catch (error) {
      const catalogError = toCatalogError(error);
      const attempt: CatalogAttemptLog = {
        catalog: this.name,
        outcome: "failure",
        failureType: catalogError.failureType,
        durationMs: Date.now() - startedAt,
        resultCount: 0,
      };
      if (catalogError.httpStatus !== undefined) {
        attempt.httpStatus = catalogError.httpStatus;
      }
      this.logAttempt(attempt);

      throw catalogError;
    }
  }

  private logAttempt(attempt: CatalogAttemptLog) {
    this.logger.log(formatCatalogAttempt(attempt));
  }
}
