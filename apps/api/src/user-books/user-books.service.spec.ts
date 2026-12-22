import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PrismaService } from "../prisma/prisma.service";
import { UserBookStatus } from "./types/user-book.type";
import { UserBooksService } from "./user-books.service";

describe("UserBooksService", () => {
  let service: UserBooksService;
  const findFirst = jest.fn();

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UserBooksService,
        { provide: PrismaService, useValue: { userBook: { findFirst } } },
      ],
    }).compile();

    service = module.get(UserBooksService);
  });

  it("rejects adding a book already in the reader's library", async () => {
    findFirst.mockResolvedValue({ id: "saved-book" });

    await expect(
      service.add("reader", {
        externalId: "solaris",
        title: "Солярис",
        authors: ["Станислав Лем"],
        status: UserBookStatus.PLANNED,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it("reports a missing book when the reader cannot update it", async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      service.update("missing-book", "reader", {
        status: UserBookStatus.COMPLETED,
        rating: 4,
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
