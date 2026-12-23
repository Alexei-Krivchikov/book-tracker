import { Injectable, NotFoundException, Logger } from "@nestjs/common";
import { AddUserBookDto } from "./dto/add-user-book.dto";
import { PrismaService } from "../../prisma/prisma.service";
import { UpdateUserBookDto } from "./dto/update-user-book.dto";
import { Prisma, type UserBook } from "@prisma/client";
import { ApiProblem } from "../../common/http-errors/api-problem";

@Injectable()
export class UserBooksService {
  private readonly logger = new Logger(UserBooksService.name);

  constructor(private prisma: PrismaService) {}

  findAll(userId: string): Promise<UserBook[]> {
    this.logger.log(`Finding all books for user: ${userId}`);

    return this.prisma.userBook.findMany({
      where: { userId },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async add(userId: string, dto: AddUserBookDto): Promise<UserBook> {
    this.logger.log(`Adding book for user: ${userId}`);
    this.logger.debug(`Book data: ${JSON.stringify(dto)}`);

    const { externalId, title, authors, description, cover, status, rating } =
      dto;

    if (!externalId) {
      this.logger.warn(
        `Add book failed - missing externalId for user: ${userId}`,
      );
      throw new ApiProblem("VALIDATION_FAILED", [
        { field: "externalId", code: "REQUIRED" },
      ]);
    }

    const existing = await this.prisma.userBook.findFirst({
      where: {
        userId,
        externalId,
      },
    });

    if (existing) {
      this.logger.warn(
        `Add book failed - book already exists for user: ${userId}, externalId: ${externalId}, title: ${title}`,
      );
      throw new ApiProblem("BOOK_ALREADY_ADDED");
    }

    this.logger.log(
      `Creating book: ${title} (externalId: ${externalId}) for user: ${userId}`,
    );

    try {
      const book = await this.prisma.userBook.create({
        data: {
          userId,
          externalId,
          title,
          authors,
          description,
          cover,
          status,
          rating,
        },
      });

      this.logger.log(
        `Book created successfully: ${book.id} - ${title} for user: ${userId}`,
      );

      return book;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ApiProblem("BOOK_ALREADY_ADDED");
      }
      throw error;
    }
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateUserBookDto,
  ): Promise<UserBook> {
    this.logger.log(`Updating book ${id} for user: ${userId}`);
    this.logger.debug(`Update data: ${JSON.stringify(dto)}`);

    const book = await this.prisma.userBook.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!book) {
      this.logger.warn(
        `Update failed - book not found: ${id} for user: ${userId}`,
      );
      throw new NotFoundException("Книга не найдена");
    }

    this.logger.log(`Book found: ${book.id} - ${book.title}`);

    const updatedBook = await this.prisma.userBook.update({
      where: { id },
      data: dto,
    });

    this.logger.log(
      `Book updated successfully: ${updatedBook.id} - ${updatedBook.title}`,
    );

    return updatedBook;
  }

  async remove(userId: string, id: string): Promise<{ count: number }> {
    this.logger.log(`Removing book ${id} for user: ${userId}`);

    const result = await this.prisma.userBook.deleteMany({
      where: {
        id,
        userId,
      },
    });

    if (result.count === 0) {
      this.logger.warn(
        `Remove failed - book not found: ${id} for user: ${userId}`,
      );
      throw new NotFoundException("Книга не найдена");
    }

    this.logger.log(
      `Book removed successfully: ${id} for user: ${userId}, deleted count: ${result.count}`,
    );

    return result;
  }
}
