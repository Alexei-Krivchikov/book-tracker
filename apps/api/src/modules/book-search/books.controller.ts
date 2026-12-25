import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { BooksService } from "./books.service";
import { ReaderAuthGuard } from "../../auth/reader-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ApiProblemResponse } from "../../common/http-errors/api-problem-response";

import {
  ApiBearerAuth,
  ApiSecurity,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { BookSearchResponseDto } from "./dto/search.dto";

@ApiTags("books")
@ApiBearerAuth("access-token")
@ApiSecurity("web-session")
@Controller("books")
@UseGuards(ReaderAuthGuard)
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Get("search")
  @ApiOperation({
    summary: "Search books",
    description: "Search books by query string and mark already added ones",
  })
  @ApiQuery({
    name: "q",
    required: true,
    example: "Harry Potter",
    description: "Search query",
  })
  @ApiResponse({
    type: BookSearchResponseDto,
    isArray: true,
    status: 200,
    description: "List of books returned successfully",
  })
  @ApiProblemResponse(401, "Authentication required")
  @ApiProblemResponse(502, "Book catalogs unavailable")
  async search(
    @Query("q") query: string,
    @CurrentUser("userId") userId: string,
  ) {
    return this.booksService.search(query, userId);
  }
}
