import { HttpService } from "@nestjs/axios";
import { Test } from "@nestjs/testing";
import { of } from "rxjs";
import { PrismaService } from "../prisma/prisma.service";
import { BooksService } from "./books.service";
import {
  CATALOG_TIMEOUTS,
  DEFAULT_CATALOG_TIMEOUTS,
} from "./catalog/catalog-timeouts";
import { GoogleBooksCatalog } from "./catalog/google-books.catalog";
import { OpenLibraryCatalog } from "./catalog/open-library.catalog";

describe("BooksService", () => {
  let service: BooksService;
  const get = jest.fn();

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        BooksService,
        GoogleBooksCatalog,
        OpenLibraryCatalog,
        {
          provide: CATALOG_TIMEOUTS,
          useValue: DEFAULT_CATALOG_TIMEOUTS,
        },
        { provide: HttpService, useValue: { get } },
        {
          provide: PrismaService,
          useValue: {
            userBook: {
              findMany: jest
                .fn()
                .mockResolvedValue([{ externalId: "solaris" }]),
            },
          },
        },
      ],
    }).compile();

    service = module.get(BooksService);
  });

  it("marks catalog results already saved in the reader's library", async () => {
    get.mockReturnValue(
      of({
        data: {
          totalItems: 2,
          items: [
            {
              id: "solaris",
              volumeInfo: { title: "Солярис", authors: ["Станислав Лем"] },
            },
            { id: "eden", volumeInfo: { title: "Эдем" } },
          ],
        },
      }),
    );

    await expect(service.search("Лем", "reader")).resolves.toEqual([
      {
        externalId: "solaris",
        title: "Солярис",
        authors: ["Станислав Лем"],
        isAdded: true,
      },
      { externalId: "eden", title: "Эдем", authors: [], isAdded: false },
    ]);
  });

  it("returns an empty list when the catalog has no matches", async () => {
    get.mockReturnValue(of({ data: { totalItems: 0 } }));

    await expect(service.search("Нет совпадений", "reader")).resolves.toEqual(
      [],
    );
  });
});
