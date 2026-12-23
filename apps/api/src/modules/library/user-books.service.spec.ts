import { NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PrismaService } from "../../prisma/prisma.service";
import { UserBookStatus } from "./types/user-book.type";
import { UserBooksService } from "./user-books.service";

describe("UserBooksService", () => {
  let service: UserBooksService;
  const findFirst = jest.fn();
  const create = jest.fn();

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UserBooksService,
        {
          provide: PrismaService,
          useValue: { userBook: { findFirst, create } },
        },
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
    ).rejects.toMatchObject({ code: "BOOK_ALREADY_ADDED" });
  });

  it("rejects adding an Open Library book already saved under its prefixed identifier", async () => {
    findFirst.mockResolvedValue({ id: "saved-open-library-book" });

    await expect(
      service.add("reader", {
        externalId: "openlibrary:/works/OL893414W",
        title: "Дюна",
        authors: ["Фрэнк Герберт"],
        status: UserBookStatus.PLANNED,
      }),
    ).rejects.toMatchObject({ code: "BOOK_ALREADY_ADDED" });

    expect(findFirst).toHaveBeenCalledWith({
      where: { userId: "reader", externalId: "openlibrary:/works/OL893414W" },
    });
  });

  it("saves an Open Library book with its prefixed externalId unchanged", async () => {
    findFirst.mockResolvedValue(null);
    create.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: "new-book", ...data }),
    );

    const book = await service.add("reader", {
      externalId: "openlibrary:/works/OL893414W",
      title: "Дюна",
      authors: ["Фрэнк Герберт"],
      status: UserBookStatus.PLANNED,
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        userId: "reader",
        externalId: "openlibrary:/works/OL893414W",
        title: "Дюна",
        authors: ["Фрэнк Герберт"],
        description: undefined,
        cover: undefined,
        status: UserBookStatus.PLANNED,
        rating: undefined,
      },
    });
    expect(book.externalId).toBe("openlibrary:/works/OL893414W");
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
