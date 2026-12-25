import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { UserBooksService } from "./user-books.service";
import { AddUserBookDto } from "./dto/add-user-book.dto";
import { ReaderAuthGuard } from "../../auth/reader-auth.guard";
import { UpdateUserBookDto } from "./dto/update-user-book.dto";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ApiProblemResponse } from "../../common/http-errors/api-problem-response";

import {
  ApiBearerAuth,
  ApiSecurity,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import {
  DeleteUserBookResponseDto,
  UserBookResponseDto,
} from "./dto/user-book-response.dto";

@ApiTags("user-books")
@ApiBearerAuth("access-token")
@ApiSecurity("web-session")
@ApiProblemResponse(401, "Authentication required")
@Controller("user-books")
@UseGuards(ReaderAuthGuard)
export class UserBooksController {
  constructor(private readonly userBooksService: UserBooksService) {}

  @Get()
  @ApiOperation({
    summary: "Get all books from user's library",
  })
  @ApiResponse({
    status: 200,
    type: UserBookResponseDto,
    isArray: true,
    description: "Books successfully loaded",
  })
  findAll(@CurrentUser("userId") userId: string) {
    return this.userBooksService.findAll(userId);
  }

  @Post()
  @ApiOperation({
    summary: "Add a book to library",
  })
  @ApiResponse({
    status: 201,
    type: UserBookResponseDto,
    description: "Book successfully added",
  })
  @ApiProblemResponse(400, "Invalid input")
  @ApiProblemResponse(409, "Book already exists")
  add(@Body() dto: AddUserBookDto, @CurrentUser("userId") userId: string) {
    return this.userBooksService.add(userId, dto);
  }

  @Patch(":id")
  @ApiOperation({
    summary: "Update book status or rating",
  })
  @ApiParam({
    name: "id",
    example: "c45c54af-dab8-4d1e-a3d0-7d6c50a12345",
  })
  @ApiResponse({
    status: 200,
    type: UserBookResponseDto,
    description: "Book successfully updated",
  })
  @ApiProblemResponse(400, "Invalid input")
  @ApiProblemResponse(404, "Book not found")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateUserBookDto,
    @CurrentUser("userId") userId: string,
  ) {
    return this.userBooksService.update(id, userId, dto);
  }

  @Delete(":id")
  @ApiOperation({
    summary: "Delete a book from library",
  })
  @ApiParam({
    name: "id",
    example: "c45c54af-dab8-4d1e-a3d0-7d6c50a12345",
  })
  @ApiResponse({
    status: 200,
    type: DeleteUserBookResponseDto,
    description: "Book successfully deleted",
  })
  @ApiProblemResponse(404, "Book not found")
  remove(@Param("id") id: string, @CurrentUser("userId") userId: string) {
    return this.userBooksService.remove(userId, id);
  }
}
