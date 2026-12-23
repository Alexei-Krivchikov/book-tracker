import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class LibraryBookLookup {
  constructor(private readonly prisma: PrismaService) {}

  async findSavedExternalIds(userId: string): Promise<ReadonlySet<string>> {
    const books = await this.prisma.userBook.findMany({
      where: { userId },
      select: { externalId: true },
    });

    return new Set(
      books
        .map((book) => book.externalId)
        .filter((id): id is string => id !== null),
    );
  }
}
