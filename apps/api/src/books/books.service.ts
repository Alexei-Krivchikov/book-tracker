import {
  BadGatewayException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";
import { PrismaService } from "../prisma/prisma.service";
import { BookSearchResponseDto } from "./dto/search.dto";
import {
  CatalogAttemptLog,
  classifyCatalogError,
  formatCatalogAttempt,
} from "./catalog/catalog-diagnostics";
import { CATALOG_TIMEOUTS } from "./catalog/catalog-timeouts";
import type { CatalogTimeouts } from "./catalog/catalog-timeouts";
import { parseGoogleBooksResponse } from "./catalog/google-books.parser";
import { CatalogBook } from "./types/catalog-book.type";

const GOOGLE_BOOKS_VOLUMES_URL = "https://www.googleapis.com/books/v1/volumes";

@Injectable()
export class BooksService {
  private readonly logger = new Logger(BooksService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly prisma: PrismaService,
    @Inject(CATALOG_TIMEOUTS)
    private readonly timeouts: CatalogTimeouts,
  ) {}

  async search(
    query: string,
    userId: string,
  ): Promise<BookSearchResponseDto[]> {
    const startTime = Date.now();
    this.logger.log(`Searching books for user: ${userId}, query: "${query}"`);

    const catalogBooks = await this.searchGoogleBooks(query);

    if (catalogBooks.length === 0) {
      this.logger.log(
        `Search completed in ${Date.now() - startTime}ms, returned 0 books`,
      );
      return [];
    }

    const userBookIds = await this.loadUserBookIds(userId);
    const mappedBooks = this.withLibraryFlags(catalogBooks, userBookIds);

    this.logger.log(
      `Search completed in ${Date.now() - startTime}ms, returned ${mappedBooks.length} books`,
    );

    return mappedBooks;
  }

  private async searchGoogleBooks(query: string): Promise<CatalogBook[]> {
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

      this.logCatalogAttempt({
        catalog: "google_books",
        outcome: "success",
        httpStatus: response.status,
        durationMs: Date.now() - startedAt,
        resultCount: books.length,
      });

      return books;
    } catch (error) {
      this.logCatalogAttempt({
        catalog: "google_books",
        outcome: "failure",
        ...classifyCatalogError(error),
        durationMs: Date.now() - startedAt,
        resultCount: 0,
      });

      throw new BadGatewayException("Book catalog is temporarily unavailable");
    }
  }

  private logCatalogAttempt(attempt: CatalogAttemptLog) {
    this.logger.log(formatCatalogAttempt(attempt));
  }

  private async loadUserBookIds(userId: string): Promise<Set<string>> {
    try {
      const userBooks = await this.prisma.userBook.findMany({
        where: { userId },
        select: { externalId: true },
      });

      return new Set(
        userBooks
          .map((book) => book.externalId)
          .filter((id): id is string => id !== null),
      );
    } catch {
      this.logger.error(
        "Database error while loading the user's library for book search",
      );
      throw new InternalServerErrorException("Book search failed");
    }
  }

  private withLibraryFlags(
    books: CatalogBook[],
    userBookIds: Set<string>,
  ): BookSearchResponseDto[] {
    const mappedBooks = books.map((book) => ({
      ...book,
      isAdded: userBookIds.has(book.externalId),
    }));

    const addedCount = mappedBooks.filter((book) => book.isAdded).length;
    this.logger.debug(
      `Mapped ${mappedBooks.length} books, ${addedCount} already in library`,
    );

    return mappedBooks;
  }
}
