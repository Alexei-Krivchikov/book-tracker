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
import { parseGoogleBooksResponse } from "./google-books.parser";
import type { CatalogBook } from "../types/catalog-book.type";

const GOOGLE_BOOKS_VOLUMES_URL = "https://www.googleapis.com/books/v1/volumes";

@Injectable()
export class GoogleBooksCatalog implements BookCatalog {
  readonly name = "google_books" as const;
  private readonly logger = new Logger(GoogleBooksCatalog.name);

  constructor(
    private readonly httpService: HttpService,
    @Inject(CATALOG_TIMEOUTS)
    private readonly timeouts: CatalogTimeouts,
  ) {}

  async search(query: string): Promise<CatalogBook[]> {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      this.logger.warn(
        "GOOGLE_API_KEY is not set; Google Books requests will run without an API key",
      );
    }

    const startedAt = Date.now();

    try {
      const response = await firstValueFrom(
        this.httpService.get<unknown>(GOOGLE_BOOKS_VOLUMES_URL, {
          params: {
            maxResults: 10,
            langRestrict: "ru",
            q: query,
            ...(apiKey ? { key: apiKey } : {}),
          },
          timeout: this.timeouts.googleBooksMs,
        }),
      );

      const books = parseGoogleBooksResponse(response.data);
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
