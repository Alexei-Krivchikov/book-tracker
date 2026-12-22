import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BookSearchResponseDto } from "./dto/search.dto";
import { CatalogError } from "./catalog/book-catalog";
import { GoogleBooksCatalog } from "./catalog/google-books.catalog";
import { OpenLibraryCatalog } from "./catalog/open-library.catalog";
import type { CatalogBook } from "./types/catalog-book.type";

@Injectable()
export class BooksService {
  private readonly logger = new Logger(BooksService.name);

  constructor(
    private readonly googleBooksCatalog: GoogleBooksCatalog,
    private readonly openLibraryCatalog: OpenLibraryCatalog,
    private readonly prisma: PrismaService,
  ) {}

  async search(
    query: string,
    userId: string,
  ): Promise<BookSearchResponseDto[]> {
    const startTime = Date.now();
    this.logger.log(`Searching books for user: ${userId}, query: "${query}"`);

    const catalogBooks = await this.searchCatalog(query);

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

  private async searchCatalog(query: string): Promise<CatalogBook[]> {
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
      throw new BadGatewayException("Book catalog is temporarily unavailable");
    }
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
