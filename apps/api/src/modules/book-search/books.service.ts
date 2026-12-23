import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";

import { CatalogService, type CatalogBook } from "../catalog";
import { LibraryBookLookup } from "../library";
import { BookSearchResponseDto } from "./dto/search.dto";

@Injectable()
export class BooksService {
  private readonly logger = new Logger(BooksService.name);

  constructor(
    private readonly catalog: CatalogService,
    private readonly library: LibraryBookLookup,
  ) {}

  async search(
    query: string,
    userId: string,
  ): Promise<BookSearchResponseDto[]> {
    const startTime = Date.now();
    this.logger.log(`Searching books for user: ${userId}, query: "${query}"`);

    const catalogBooks = await this.catalog.search(query);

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

  private async loadUserBookIds(userId: string): Promise<ReadonlySet<string>> {
    try {
      return await this.library.findSavedExternalIds(userId);
    } catch {
      this.logger.error(
        "Database error while loading the user's library for book search",
      );
      throw new InternalServerErrorException("Book search failed");
    }
  }

  private withLibraryFlags(
    books: CatalogBook[],
    userBookIds: ReadonlySet<string>,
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
